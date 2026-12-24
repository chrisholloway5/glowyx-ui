"use client";

import { forwardRef } from "react";
import {
  drawOn,
  type IconMotion,
  type IconPart,
  nudge,
  pop,
  swing,
  turn,
} from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedHealthIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[], mirror = false) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedHealthIconProps>((props, ref) => (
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
const closed = (d: string, motion?: IconMotion): IconPart => ({ ...line(d, motion), fill: true });

/** For the long things, which are drawn lying down and stand from the lower left to the upper right. */
const diagonal = "rotate(-45 12 12)";

export const AnimatedHeartPulseIcon = /* @__PURE__ */ create(
  "AnimatedHeartPulseIcon",
  (): readonly IconPart[] => [
    closed(
      "M12 20.5C5.5 16.2 3 12.8 3 9.2a4.9 4.9 0 0 1 9-2.6 4.9 4.9 0 0 1 9 2.6c0 3.6-2.5 7-9 11.3z",
      // One beat and no more: beside a text it distracts, and in a clinic it could pass for a reading.
      { ...pop(1.08, 450, [12, 12]), delay: 350 },
    ),
    {
      shape: "path",
      attrs: { d: "M7 11.5h2.25l1.75-3 2.25 5 1.5-2H17", pathLength: 100 },
      motion: drawOn(600),
    },
  ],
);

export const AnimatedStethoscopeIcon = /* @__PURE__ */ create(
  "AnimatedStethoscopeIcon",
  (): readonly IconPart[] => [
    line("M7 3H6a2 2 0 0 0-2 2v4a5 5 0 0 0 10 0V5a2 2 0 0 0-2-2h-1M9 14v2a5 5 0 0 0 10 0v-3"),
    {
      shape: "circle",
      attrs: { cx: 19, cy: 11, r: 2 },
      fill: true,
      motion: pop(1.25, 600, [19, 11]),
    },
  ],
);

export const AnimatedPillIcon = /* @__PURE__ */ create(
  "AnimatedPillIcon",
  (): readonly IconPart[] => {
    // Along the pill: 1.5 units each.
    const apart = 1.06;
    return [
      {
        shape: "path",
        attrs: { d: "M12 7.5H6.5a4.5 4.5 0 0 0 0 9H12", transform: diagonal },
        motion: nudge(-apart, apart, 600),
      },
      {
        shape: "path",
        attrs: { d: "M12 7.5h5.5a4.5 4.5 0 0 1 0 9H12z", transform: diagonal },
        fill: true,
        motion: nudge(apart, -apart, 600),
      },
    ];
  },
);

export const AnimatedSyringeIcon = /* @__PURE__ */ create(
  "AnimatedSyringeIcon",
  (): readonly IconPart[] => [
    { shape: "path", attrs: { d: "M5 12H-.5", transform: diagonal } },
    {
      shape: "rect",
      attrs: { x: 5, y: 8, width: 11, height: 8, rx: 1.5, transform: diagonal },
      fill: true,
    },
    {
      shape: "path",
      attrs: { d: "M11 8v8M16 12h5.5M21.5 9v6", transform: diagonal },
      motion: nudge(-1.41, 1.41, 700),
    },
  ],
);

export const AnimatedToothIcon = /* @__PURE__ */ create("AnimatedToothIcon", () => [
  closed(
    "M12 5.1c-1.5-1-2.9-1.6-4.4-1.6C4.9 3.5 3 5.5 3 8.3c0 2.3.9 3.7 1.5 5.6.6 2.1.8 6.9 3.1 6.9 2.3 0 1.7-5.6 4.4-5.6s2.1 5.6 4.4 5.6c2.3 0 2.5-4.8 3.1-6.9.6-1.9 1.5-3.3 1.5-5.6 0-2.8-1.9-4.8-4.6-4.8-1.5 0-2.9.6-4.4 1.6z",
  ),
  line("M7 9.25c0-1 .6-1.75 1.5-1.75", {
    duration: 700,
    keyframes: [
      { translate: "0px 0px", opacity: 1, easing: "ease-in" },
      { translate: "8px 0px", opacity: 0, offset: 0.6 },
      { translate: "0px 0px", opacity: 0, offset: 0.6 },
      { translate: "0px 0px", opacity: 1 },
    ],
  }),
]);

export const AnimatedDumbbellIcon = /* @__PURE__ */ create(
  "AnimatedDumbbellIcon",
  (): readonly IconPart[] => {
    const lift = nudge(0, -3, 700);
    const plate = (x: number): IconPart => ({
      shape: "rect",
      attrs: { x, y: 6, width: 4, height: 12, rx: 1.5 },
      fill: true,
      motion: lift,
    });
    return [plate(5), plate(15), line("M9 12h6M2.5 10.5v3M21.5 10.5v3", lift)];
  },
);

export const AnimatedRunningIcon = /* @__PURE__ */ create(
  "AnimatedRunningIcon",
  (): readonly IconPart[] => [
    { shape: "circle", attrs: { cx: 15.5, cy: 5, r: 2 } },
    line("M12.5 9.5 10.5 15"),
    line("M12.5 9.5 16 12l3.5-1", turn(30, 700, [12.5, 9.5])),
    line("M12.5 9.5H8.5l-2 3", turn(-30, 700, [12.5, 9.5])),
    line("M10.5 15l4 1.5-.5 4.5", turn(30, 700, [10.5, 15])),
    line("M10.5 15l-2 3.5H4", turn(-30, 700, [10.5, 15])),
  ],
  true,
);

export const AnimatedAppleIcon = /* @__PURE__ */ create("AnimatedAppleIcon", () => [
  closed(
    "M12 9c-1.3-.8-2.6-1.2-3.9-1.2-2.8 0-4.6 2.2-4.6 5.2 0 4.2 2.7 8 5.3 8 1.2 0 2-.5 3.2-.5s2 .5 3.2.500c2.6 0 5.3-3.8 5.3-8 0-3-1.8-5.2-4.6-5.2-1.3 0-2.6.400-3.9 1.2z",
  ),
  closed("M12 9V7.5C12 5 13.5 3.25 16.25 3c.25 2.75-1.5 4.5-4.25 4.5", swing(14, 900, [12, 8])),
]);

export const AnimatedDropletIcon = /* @__PURE__ */ create("AnimatedDropletIcon", () => [
  closed(
    "M12 3c2.7 3 4.75 5.5 4.75 8.25a4.75 4.75 0 0 1-9.5 0C7.25 8.5 9.3 6 12 3z",
    nudge(0, 2, 700),
  ),
  line("M4 18.5c1.9 1.6 4.7 2.5 8 2.5s6.1-.9 8-2.5", {
    duration: 700,
    delay: 150,
    origin: [12, 21],
    keyframes: [
      { scale: "1", opacity: 1, offset: 0 },
      { scale: "0.2", opacity: 0, offset: 0.1, easing: "ease-out" },
      { scale: "1", opacity: 1, offset: 1 },
    ],
  }),
]);

export const AnimatedLeafIcon = /* @__PURE__ */ create("AnimatedLeafIcon", () => [
  closed(
    "M20.5 3.5c1 8-1.75 15-8.75 15-4 0-6.75-2.7-6.75-6.25C5 6.75 11 4.5 20.5 3.5z",
    swing(5, 1000, [3.5, 20.5]),
  ),
  line("M3.5 20.5C5.5 16 9 12.75 14 10.5", swing(5, 1000, [3.5, 20.5])),
]);

export const AnimatedPawIcon = /* @__PURE__ */ create(
  "AnimatedPawIcon",
  (): readonly IconPart[] => {
    const toe = (cx: number, cy: number, delay: number): IconPart => ({
      shape: "circle",
      attrs: { cx, cy, r: 1.75 },
      fill: true,
      motion: { ...nudge(0, 1.25, 350), delay },
    });
    return [
      closed(
        "M12 12.25c-2.7 0-5.5 3-5.5 5.7 0 1.8 1.2 3.05 2.75 3.05 1.1 0 1.75-.5 2.75-.5s1.65.500 2.75.500c1.55 0 2.75-1.25 2.75-3.05 0-2.7-2.8-5.7-5.5-5.7z",
      ),
      toe(4.75, 11, 0),
      toe(9.25, 5.75, 90),
      toe(14.75, 5.75, 180),
      toe(19.25, 11, 270),
    ];
  },
);

export const AnimatedBandageIcon = /* @__PURE__ */ create(
  "AnimatedBandageIcon",
  (): readonly IconPart[] => {
    const settle = (at: readonly [number, number], delay: number): IconMotion => ({
      ...pop(0.85, 500, at),
      delay,
    });
    return [
      {
        shape: "path",
        attrs: { d: "M8 7.75H6.25a4.25 4.25 0 0 0 0 8.5H8", transform: diagonal },
        fill: true,
        motion: settle([9.17, 14.83], 0),
      },
      {
        shape: "path",
        attrs: { d: "M16 7.75h1.75a4.25 4.25 0 0 1 0 8.5H16", transform: diagonal },
        fill: true,
        motion: settle([14.83, 9.17], 150),
      },
      {
        shape: "path",
        attrs: { d: "M8 7.75h8v8.5H8z", transform: diagonal },
        fill: true,
      },
      { shape: "path", attrs: { d: "M12 10.5v.01M12 13.5v.01", transform: diagonal } },
    ];
  },
);
