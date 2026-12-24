"use client";

import { forwardRef } from "react";
import { type IconMotion, type IconPart, swing } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedWeatherIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[]) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedWeatherIconProps>((props, ref) => (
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

/** A tint without a line, for a shape that goes on behind the cloud and so has no closed line. */
const tint = (d: string, motion?: IconMotion): IconPart => ({
  shape: "path",
  attrs: { d, stroke: "none" },
  fill: true,
  motion,
});

/** The one cloud of the family, 18 by 12 units, without its lower edge. */
const cloudEdge = (top: number) =>
  `M17 ${top + 12}a4 4 0 1 0-.21-7.99 5.5 5.5 0 0 0-10.6.07A4 4 0 0 0 7 ${top + 12}`;
const cloud = (top: number, motion?: IconMotion): IconPart => ({
  shape: "path",
  attrs: { d: `${cloudEdge(top)}z` },
  fill: true,
  motion,
});

/** There and back, for what sways or drifts. */
const drift = (x: number, ms: number): IconMotion => ({
  duration: ms,
  easing: "ease-in-out",
  keyframes: [
    { translate: "0px" },
    { translate: `${x}px`, offset: 0.3 },
    { translate: `${-x / 2}px`, offset: 0.7 },
    { translate: "0px" },
  ],
});

/** Sinks and fades, and comes up again from `y` units below: soon, or it shows through the cloud. */
const rise = (y: number, ms: number): IconMotion => ({
  duration: ms,
  keyframes: [
    { translate: "0px 0px", opacity: 1, easing: "ease-in" },
    { translate: `0px ${y / 2}px`, opacity: 0, offset: 0.2 },
    { translate: `0px ${y}px`, opacity: 0, offset: 0.35, easing: "ease-out" },
    { translate: "0px 0px", opacity: 1 },
  ],
});

/**
 * Falls out of the picture and in again from above, at one speed, so that a repeat has no seam. `sway`
 * is how far it goes to the side on the way.
 */
const fall = (x: number, y: number, ms: number, delay: number, sway = 0): IconMotion => ({
  duration: ms,
  delay,
  keyframes: [
    { translate: "0px 0px", opacity: 1 },
    { translate: `${x + sway}px ${y}px`, opacity: 0, offset: 0.5 },
    { translate: `${-x - sway}px ${-y}px`, opacity: 0, offset: 0.5 },
    { translate: "0px 0px", opacity: 1 },
  ],
});

/** A line that runs out at its end and in again at its start. */
const run = (d: string, delay: number): IconPart => ({
  shape: "path",
  attrs: { d, pathLength: 100 },
  motion: {
    duration: 900,
    delay,
    keyframes: [
      { strokeDasharray: "100px 200px", strokeDashoffset: "0px", easing: "ease-in" },
      { strokeDasharray: "100px 200px", strokeDashoffset: "-101px", offset: 0.4 },
      {
        strokeDasharray: "100px 200px",
        strokeDashoffset: "101px",
        offset: 0.4,
        easing: "ease-out",
      },
      { strokeDasharray: "100px 200px", strokeDashoffset: "0px" },
    ],
  },
});

export const AnimatedSunIcon = /* @__PURE__ */ create(
  "AnimatedSunIcon",
  (): readonly IconPart[] => [
    { shape: "circle", attrs: { cx: 12, cy: 12, r: 4 }, fill: true },
    line(
      "M19 12h2M16.95 16.95l1.41 1.41M12 19v2M7.05 16.95l-1.41 1.41M5 12H3M7.05 7.05 5.64 5.64M12 5V3M16.95 7.05l1.41-1.41",
      // By exactly one ray, which looks as it did before.
      {
        duration: 700,
        origin: [12, 12],
        easing: "ease-in-out",
        keyframes: [{ rotate: "0deg" }, { rotate: "45deg" }],
      },
    ),
  ],
);

export const AnimatedMoonIcon = /* @__PURE__ */ create(
  "AnimatedMoonIcon",
  (): readonly IconPart[] => [
    {
      shape: "path",
      attrs: { d: "M21 12.12A9 9 0 1 1 11.88 3 6.5 6.5 0 0 0 21 12.12z" },
      fill: true,
      motion: swing(-10, 900, [12, 12]),
    },
    line("M18 4v4M16 6h4", {
      duration: 900,
      origin: [18, 6],
      keyframes: [
        { scale: "1", opacity: 1, easing: "ease-out" },
        { scale: "0.4", opacity: 0, offset: 0.3, easing: "ease-out" },
        { scale: "1.2", opacity: 1, offset: 0.7, easing: "ease-in-out" },
        { scale: "1", opacity: 1 },
      ],
    }),
  ],
);

export const AnimatedCloudIcon = /* @__PURE__ */ create("AnimatedCloudIcon", () => [
  cloud(6, drift(2, 1200)),
]);

export const AnimatedCloudSunIcon = /* @__PURE__ */ create("AnimatedCloudSunIcon", () => {
  const up = rise(2.5, 800);
  return [
    tint("M11.55 9a2.8 2.8 0 1 1 4.69 2.72A5.5 5.5 0 0 0 11.55 9z", up),
    line("M11.55 9a2.8 2.8 0 1 1 4.69 2.72", up),
    line("M10.18 5.68l-.71-.7M14.25 4V3M18.32 5.68l.7-.7M20 9.75h1", up),
    cloud(9),
  ];
});

export const AnimatedRainIcon = /* @__PURE__ */ create("AnimatedRainIcon", () => [
  cloud(3),
  line("M8.4 18.5 7.6 21", fall(-0.5, 1.6, 600, 0)),
  line("M12.4 18.5l-.8 2.5", fall(-0.5, 1.6, 600, 150)),
  line("M16.4 18.5l-.8 2.5", fall(-0.5, 1.6, 600, 300)),
]);

export const AnimatedSnowIcon = /* @__PURE__ */ create("AnimatedSnowIcon", () => [
  cloud(3),
  line("M8 18.25v.01", fall(0, 1.8, 1300, 0, 0.8)),
  line("M12 18.25v.01", fall(0, 1.8, 1300, 350, -0.8)),
  line("M16 18.25v.01", fall(0, 1.8, 1300, 150, 0.8)),
  line("M10 21v.01", fall(0, 1.8, 1300, 500, -0.8)),
  line("M14 21v.01", fall(0, 1.8, 1300, 250, 0.8)),
]);

export const AnimatedLightningIcon = /* @__PURE__ */ create(
  "AnimatedLightningIcon",
  (): readonly IconPart[] => {
    const dash = { strokeDasharray: "100px 200px" };
    const undrawn = { ...dash, strokeDashoffset: "101px" };
    const drawn = { ...dash, strokeDashoffset: "0px" };
    return [
      // Open below, where the bolt comes out.
      { shape: "path", attrs: { d: cloudEdge(3) }, fill: true },
      {
        shape: "path",
        attrs: { d: "M12.75 11.5 10 16h4l-2.75 5", pathLength: 100 },
        // Fast flashes can bring on seizures (WCAG 2.3.1): in more than a second the bolt goes and comes
        // back once, and the wait at the end belongs to it.
        motion: {
          duration: 1200,
          keyframes: [
            { ...drawn, opacity: 1, offset: 0, easing: "ease-out" },
            { ...drawn, opacity: 0, offset: 0.2 },
            { ...undrawn, opacity: 0, offset: 0.2 },
            { ...undrawn, opacity: 1, offset: 0.25, easing: "ease-in" },
            { ...drawn, opacity: 1, offset: 0.45 },
            { ...drawn, opacity: 1, offset: 1 },
          ],
        },
      },
    ];
  },
);

export const AnimatedWindIcon = /* @__PURE__ */ create("AnimatedWindIcon", () => [
  run("M3 8.5h7a2.75 2.75 0 1 0-2.6-3.65", 0),
  run("M3 12.5h15a3 3 0 1 0-2.85-3.95", 80),
  run("M3 16.5h10a2.25 2.25 0 1 1-2.1 3.05", 160),
]);

export const AnimatedFogIcon = /* @__PURE__ */ create("AnimatedFogIcon", () => [
  line("M21 12a4 4 0 0 0-4.21-3.99 5.5 5.5 0 0 0-10.6.07A4 4 0 0 0 3 12"),
  line("M3 16h11M18 16h3", drift(1.5, 1400)),
  line("M3 20h3M10 20h11", drift(-1.5, 1400)),
]);

export const AnimatedThermometerIcon = /* @__PURE__ */ create(
  "AnimatedThermometerIcon",
  (): readonly IconPart[] => {
    const level = (share: number) => ({ strokeDasharray: `${share}px 200px` });
    return [
      {
        shape: "path",
        attrs: { d: "M9 13.15V6a3 3 0 0 1 6 0v7.15a4.5 4.5 0 1 1-6 0z" },
        fill: true,
      },
      { shape: "circle", attrs: { cx: 12, cy: 16.5, r: 0.75 } },
      {
        shape: "path",
        attrs: { d: "M12 16.5v-10", pathLength: 100, strokeDasharray: "60 200" },
        motion: {
          duration: 1000,
          easing: "ease-in-out",
          keyframes: [
            level(60),
            { ...level(100), offset: 0.4 },
            { ...level(45), offset: 0.75 },
            level(60),
          ],
        },
      },
    ];
  },
);

export const AnimatedCloudMoonIcon = /* @__PURE__ */ create("AnimatedCloudMoonIcon", () => {
  const up = rise(2.5, 800);
  const moon = "M10.04 9.2a5.5 5.5 0 0 1 4.92-6.17 4.5 4.5 0 0 0 6.01 6.01 5.5 5.5 0 0 1-2.65 4.18";
  return [
    // Round the two hills of the cloud that hide the rest of it.
    tint(`${moon}A4 4 0 0 0 16.79 13.01 5.5 5.5 0 0 0 10.04 9.2z`, up),
    line(moon, up),
    cloud(9),
  ];
});

export const AnimatedSunriseIcon = /* @__PURE__ */ create(
  "AnimatedSunriseIcon",
  (): readonly IconPart[] => [
    { shape: "path", attrs: { d: "M7 15a5 5 0 0 1 10 0" }, fill: true, motion: rise(2.5, 800) },
    { ...line("M12 7V5M6.34 9.34 4.93 7.93M17.66 9.34l1.41-1.41"), motion: rise(2.5, 800) },
    line("M3 15h18M8 19h8"),
  ],
);
