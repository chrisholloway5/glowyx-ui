import { forwardRef } from "react";
import { drawOn, type IconMotion, type IconPart, nudge } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedAlertIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[]) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedAlertIconProps>((props, ref) => (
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
/** A line that draws itself. */
const drawn = (d: string, ms: number, delay?: number): IconPart => ({
  shape: "path",
  attrs: { d, pathLength: 100 },
  motion: drawOn(ms, delay),
});
const closed = (d: string, motion?: IconMotion): IconPart => ({ ...line(d, motion), fill: true });
/** Without a line, so that it is as large in every weight. */
const dot = (cy: number, motion?: IconMotion): IconPart => ({
  shape: "circle",
  attrs: { cx: 12, cy, r: 1.25, fill: "currentColor", stroke: "none" },
  motion,
});

/** The rings here are as large as that of Task Status Icon, and two of the marks in them are its own. */
const ring: IconPart = { shape: "circle", attrs: { cx: 12, cy: 12, r: 9 }, fill: true };
/** From the top and round with the clock. */
const drawnRing: IconPart = {
  shape: "circle",
  attrs: { cx: 12, cy: 12, r: 9, pathLength: 100, transform: "rotate(-90 12 12)" },
  fill: true,
  motion: drawOn(350),
};

export const AnimatedInfoIcon = /* @__PURE__ */ create("AnimatedInfoIcon", () => [
  ring,
  dot(7.75, {
    duration: 500,
    keyframes: [
      { translate: "0px 0px", easing: "ease-out" },
      { translate: "0px -1.5px", offset: 0.35, easing: "ease-in" },
      { translate: "0px 0.5px", offset: 0.65, easing: "ease-out" },
      { translate: "0px 0px" },
    ],
  }),
  // It gives when the point lands on it.
  line("M10.25 11.25H12v5.25", { ...nudge(0, 0.5, 200), delay: 300 }),
]);

export const AnimatedWarningIcon = /* @__PURE__ */ create(
  "AnimatedWarningIcon",
  (): readonly IconPart[] => {
    /** One short shake. A sign that shakes for ever is a fault. */
    const shake: IconMotion = {
      duration: 500,
      easing: "ease-in-out",
      origin: [12, 14],
      keyframes: [0, -7, 6, -4, 2, 0].map((angle) => ({ rotate: `${angle}deg` })),
    };
    return [
      closed(
        "M9.75 5a2.6 2.6 0 0 1 4.5 0l6.4 11.1A2.6 2.6 0 0 1 18.4 20H5.6a2.6 2.6 0 0 1-2.25-3.9z",
        shake,
      ),
      line("M12 9v3.75", shake),
      dot(16.25, shake),
    ];
  },
);

export const AnimatedCircleCheckIcon = /* @__PURE__ */ create("AnimatedCircleCheckIcon", () => [
  drawnRing,
  drawn("m8 12.25 2.75 2.75L16 9.5", 250, 300),
]);

export const AnimatedCircleXIcon = /* @__PURE__ */ create("AnimatedCircleXIcon", () => [
  drawnRing,
  drawn("m9 9 6 6", 150, 300),
  drawn("m15 9-6 6", 150, 420),
]);

export const AnimatedQuestionIcon = /* @__PURE__ */ create("AnimatedQuestionIcon", () => [
  ring,
  drawn("M9.25 9.25a2.75 2.75 0 1 1 3.6 2.6c-.55.2-.85.6-.85 1.15v.5", 450),
  dot(16.75, {
    duration: 650,
    origin: [12, 16.75],
    keyframes: [
      { opacity: 1, scale: "1", offset: 0 },
      { opacity: 0, scale: "1", offset: 0 },
      { opacity: 0, scale: "0.4", offset: 0.65 },
      { opacity: 1, scale: "0.4", offset: 0.65, easing: "ease-out" },
      { opacity: 1, scale: "1" },
    ],
  }),
]);

export const AnimatedBanIcon = /* @__PURE__ */ create("AnimatedBanIcon", () => [
  ring,
  drawn("M5.64 5.64l12.72 12.72", 350),
]);

export const AnimatedFlameIcon = /* @__PURE__ */ create("AnimatedFlameIcon", () => [
  closed(
    "M12.7 3c.45 3.7 5.55 5.55 5.55 11.3 0 3.7-2.8 6.7-6.25 6.7s-6.25-3-6.25-6.7c0-2.55.9-4.15 2.1-5.8.45.9.9 1.6 1.85 2.1C11.3 8.5 12.25 6 12.7 3z",
  ),
  line("M12.2 12.25c.4 1.1 1.8 1.7 1.8 3.25a2 2 0 0 1-4 0c0-1.3 1.5-1.9 2.2-3.25z", {
    duration: 900,
    easing: "ease-in-out",
    // From its foot upwards, twice.
    origin: [12, 17.5],
    keyframes: ["1 1", "0.85 1.25", "1.1 0.8", "0.9 1.15", "1.05 0.9", "1 1"].map((scale) => ({
      scale,
    })),
  }),
]);

export const AnimatedSirenIcon = /* @__PURE__ */ create(
  "AnimatedSirenIcon",
  (): readonly IconPart[] => {
    /** Out from the lamp, by `x` and `y` units, to the place where it stands. */
    const ray = (d: string, x: number, y: number, delay: number): IconPart =>
      line(d, {
        duration: 500,
        delay,
        keyframes: [
          { translate: "0px 0px", opacity: 1, offset: 0 },
          { translate: "0px 0px", opacity: 0, offset: 0.25 },
          { translate: `${-x}px ${-y}px`, opacity: 0, offset: 0.25, easing: "ease-out" },
          { translate: "0px 0px", opacity: 1, offset: 1 },
        ],
      });
    return [
      closed("M7 17v-4a5 5 0 0 1 10 0v4"),
      {
        shape: "rect",
        attrs: { x: 4, y: 17, width: 16, height: 4, rx: 1.5 },
        fill: true,
      },
      ray("M5.3 6.3l1 1", -1.25, -1.25, 0),
      ray("M12 3v1.25", 0, -1.75, 100),
      ray("M18.7 6.3l-1 1", 1.25, -1.25, 200),
    ];
  },
);
