import { forwardRef } from "react";
import { drawOn, type IconMotion, type IconPart } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedPeopleIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[]) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedPeopleIconProps>((props, ref) => (
    <AnimatedIcon ref={ref} {...props} parts={drawing} />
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
/** A line that draws itself. */
const drawn = (d: string, ms: number, delay?: number): IconPart => ({
  shape: "path",
  attrs: { d, pathLength: 100 },
  motion: drawOn(ms, delay),
});
const ring = (cx: number, cy: number, r: number, motion?: IconMotion): IconPart => ({
  shape: "circle",
  attrs: { cx, cy, r },
  fill: true,
  motion,
});
/** Without a line, so that it is as large in every weight. */
const dot = (cx: number, cy: number, r: number, motion?: IconMotion): IconPart => ({
  shape: "circle",
  attrs: { cx, cy, r, fill: "currentColor", stroke: "none" },
  motion,
});

const head = (motion?: IconMotion) => ring(12, 6.75, 4.5, motion);
/** Shoulders without the corner where a sign stands. */
const shoulders = () =>
  closed("M12.94 21.75H6A2.25 2.25 0 0 1 3.75 19.5 5.25 5.25 0 0 1 9 14.25h5.78");

export const AnimatedUserIcon = /* @__PURE__ */ create("AnimatedUserIcon", () => [
  head({
    duration: 450,
    keyframes: [
      { translate: "0px 0px", easing: "ease-in-out" },
      { translate: "0px 1.25px", offset: 0.4, easing: "ease-in-out" },
      { translate: "0px -0.25px", offset: 0.75, easing: "ease-in-out" },
      { translate: "0px 0px" },
    ],
  }),
  closed(
    "M3.75 19.5A5.25 5.25 0 0 1 9 14.25h6a5.25 5.25 0 0 1 5.25 5.25A2.25 2.25 0 0 1 18 21.75H6A2.25 2.25 0 0 1 3.75 19.5Z",
  ),
]);

export const AnimatedUserPlusIcon = /* @__PURE__ */ create("AnimatedUserPlusIcon", () => [
  head(),
  shoulders(),
  line("M15.75 18.75h6m-3-3v6", {
    duration: 450,
    origin: [18.75, 18.75],
    keyframes: [
      { scale: "1", easing: "ease-in" },
      { scale: "0.3", offset: 0.35, easing: "ease-out" },
      { scale: "1.12", offset: 0.75, easing: "ease-in-out" },
      { scale: "1" },
    ],
  }),
]);

export const AnimatedUserCheckIcon = /* @__PURE__ */ create("AnimatedUserCheckIcon", () => [
  head(),
  shoulders(),
  drawn("M15.75 19l2 2 4-4.5", 350),
]);

export const AnimatedUserXIcon = /* @__PURE__ */ create("AnimatedUserXIcon", () => [
  head(),
  shoulders(),
  drawn("M16.25 16.25l5 5", 180),
  drawn("M21.25 16.25l-5 5", 180, 180),
]);

export const AnimatedUsersIcon = /* @__PURE__ */ create("AnimatedUsersIcon", () => [
  ring(9, 7.5, 3.75),
  closed(
    "M2.25 18A3.75 3.75 0 0 1 6 14.25h6A3.75 3.75 0 0 1 15.75 18a2.25 2.25 0 0 1-2.25 2.25h-9A2.25 2.25 0 0 1 2.25 18Z",
  ),
  // It fades on its way behind the first one, who has no ground to hide it with.
  line(
    "M14.63 3.77A3.75 3.75 0 0 1 18.75 7.5a3.75 3.75 0 0 1-4.12 3.73M17.61 14.25H18A3.75 3.75 0 0 1 21.75 18a2.25 2.25 0 0 1-2.25 2.25H18.24",
    {
      duration: 550,
      keyframes: [
        { translate: "0px 0px", opacity: 1, easing: "ease-in" },
        { translate: "-2.5px 0px", opacity: 0, offset: 0.35, easing: "ease-out" },
        { translate: "0px 0px", opacity: 1 },
      ],
    },
  ),
]);

export const AnimatedSmileIcon = /* @__PURE__ */ create("AnimatedSmileIcon", () => {
  const blink: IconMotion = {
    duration: 450,
    origin: [12, 10],
    keyframes: [
      { scale: "1 1", easing: "ease-in" },
      { scale: "1 0.1", offset: 0.3, easing: "ease-out" },
      { scale: "1 1", offset: 0.6 },
      { scale: "1 1" },
    ],
  };
  return [
    ring(12, 12, 9.75),
    dot(8.75, 10, 1.25, blink),
    dot(15.25, 10, 1.25, blink),
    line("M7.45 13.88a5.25 5.25 0 0 0 9.1 0", {
      duration: 450,
      origin: [12, 14],
      keyframes: [
        { scale: "1 1", easing: "ease-out" },
        { scale: "1.15 1.25", offset: 0.5, easing: "ease-in-out" },
        { scale: "1 1" },
      ],
    }),
  ];
});

export const AnimatedHandWaveIcon = /* @__PURE__ */ create("AnimatedHandWaveIcon", () => {
  const wave: IconMotion = {
    duration: 700,
    origin: [14.5, 18.5],
    keyframes: [0, 12, -6, 12, -4, 0].map((angle) => ({
      rotate: `${angle}deg`,
      easing: "ease-in-out",
    })),
  };
  return [
    closed(
      "M9.38 14.96L5.75 8.68a1.5 1.5 0 0 1 2.6-1.5l-.37-.65a1.5 1.5 0 0 1 2.59-1.5l.38.65a1.5 1.5 0 0 1 2.6-1.5l3.75 6.49a6 6 0 0 1-2.2 8.2 6 6 0 0 1-5.7.12l-3.24-1.6a1.51 1.51 0 0 1 .95-2.86Z",
      wave,
    ),
    line("M8.35 7.18l2.25 3.9m.35-5.4l2.25 3.9", wave),
    line("M2.46 14.03a9.75 9.75 0 0 1 .27-5.04M19.99 6.41a9.75 9.75 0 0 1 1.72 6.44"),
  ];
});

const shield = () =>
  closed(
    "M11.25 2.5a2.25 2.25 0 0 1 1.5 0l6.5 2.25a1.5 1.5 0 0 1 1 1.5V11.5c0 5-3.25 8.25-7.25 10a2.5 2.5 0 0 1-2 0c-4-1.75-7.25-5-7.25-10V6.25a1.5 1.5 0 0 1 1-1.5Z",
  );

export const AnimatedShieldCheckIcon = /* @__PURE__ */ create("AnimatedShieldCheckIcon", () => [
  shield(),
  drawn("M8.25 12.25L11 15l4.75-5.75", 350),
]);

export const AnimatedShieldAlertIcon = /* @__PURE__ */ create("AnimatedShieldAlertIcon", () => {
  const hop: IconMotion = {
    duration: 500,
    keyframes: [
      { translate: "0px 0px", easing: "ease-out" },
      { translate: "0px -1.5px", offset: 0.3, easing: "ease-in" },
      { translate: "0px 0px", offset: 0.6, easing: "ease-out" },
      { translate: "0px -0.5px", offset: 0.8, easing: "ease-in" },
      { translate: "0px 0px" },
    ],
  };
  return [shield(), line("M12 7.5v5.25", hop), dot(12, 16.25, 1.25, hop)];
});

export const AnimatedKeyIcon = /* @__PURE__ */ create("AnimatedKeyIcon", () => {
  // As far each way as the box lets it: 25 degrees in all.
  const turns: IconMotion = {
    duration: 550,
    origin: [10, 14],
    keyframes: [
      { rotate: "0deg", easing: "ease-in-out" },
      { rotate: "-17deg", offset: 0.4, easing: "ease-in-out" },
      { rotate: "8deg", offset: 0.75, easing: "ease-in-out" },
      { rotate: "0deg" },
    ],
  };
  return [
    ring(8.25, 15.75, 6, turns),
    dot(8.25, 15.75, 1.5, turns),
    line("M12.5 11.5l7.75-7.75 1.5 1.5m-4.5 1.5L19.5 9", turns),
  ];
});

export const AnimatedFingerprintIcon = /* @__PURE__ */ create("AnimatedFingerprintIcon", () => [
  drawn("M8.75 21c.75-2 1-4.5 1-7.5v-3a2.25 2.25 0 0 1 4.5 0v3c0 2.75-.25 5.25-1 8", 300),
  drawn(
    "M5.25 18.75c1-1.5 1.5-3.25 1.5-5.25v-3a5.25 5.25 0 0 1 10.5 0v3c0 2.25-.25 4.5-.75 6.75",
    300,
    150,
  ),
  drawn("M3.75 14.25V10.5a8.25 8.25 0 0 1 12.5-7", 300, 300),
  drawn("M18.75 5.75a8.25 8.25 0 0 1 1.5 4.75v3c0 1.5-.25 3-.5 4.25", 300, 300),
]);

export const AnimatedFaceScanIcon = /* @__PURE__ */ create(
  "AnimatedFaceScanIcon",
  (): readonly IconPart[] => [
    line(
      "M3.75 8.25V6.75a3 3 0 0 1 3-3h1.5m7.5 0h1.5a3 3 0 0 1 3 3v1.5m0 7.5v1.5a3 3 0 0 1-3 3h-1.5m-7.5 0H6.75a3 3 0 0 1-3-3v-1.5",
    ),
    dot(9, 10, 1.25),
    dot(15, 10, 1.25),
    line("M8.75 14.25a4 4 0 0 0 6.5 0"),
    {
      shape: "path",
      attrs: { d: "M7 6.75h10", opacity: 0 },
      motion: {
        duration: 700,
        keyframes: [
          { translate: "0px 0px", opacity: 0, easing: "ease-in-out" },
          { translate: "0px 1.5px", opacity: 1, offset: 0.2, easing: "ease-in-out" },
          { translate: "0px 9px", opacity: 1, offset: 0.8, easing: "ease-in-out" },
          { translate: "0px 10.5px", opacity: 0, offset: 1 },
          { translate: "0px 0px", opacity: 0, offset: 1 },
        ],
      },
    },
  ],
);
