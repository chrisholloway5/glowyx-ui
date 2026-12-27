import { forwardRef } from "react";
import { drawOn, type IconMotion, type IconPart, nudge, turn } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedActionIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[]) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedActionIconProps>((props, ref) => (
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

/** Turns on by `degrees`, after which the drawing looks as it did before. */
const turnOn = (degrees: number, ms: number): IconMotion => ({
  duration: ms,
  origin: [12, 12],
  easing: "ease-in-out",
  keyframes: [{ rotate: "0deg" }, { rotate: `${degrees}deg` }],
});

export const AnimatedPlusIcon = /* @__PURE__ */ create("AnimatedPlusIcon", () => [
  line("M12 5v14M5 12h14", turnOn(90, 400)),
]);

export const AnimatedCloseIcon = /* @__PURE__ */ create("AnimatedCloseIcon", () => [
  drawn("M6 6l12 12", 250),
  drawn("M18 6 6 18", 250, 200),
]);

export const AnimatedCheckIcon = /* @__PURE__ */ create("AnimatedCheckIcon", () => [
  drawn("M4.5 12.5l5 5L19.5 7", 450),
]);

export const AnimatedEditIcon = /* @__PURE__ */ create("AnimatedEditIcon", () => [
  closed("M3.5 20.5l1-4.5L15.7 4.8a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8 19.5z", {
    duration: 700,
    keyframes: [
      { translate: "0px 0px", easing: "ease-in-out" },
      { translate: "2.4px 0px", offset: 0.5, easing: "ease-out" },
      { translate: "1.4px -1.4px", offset: 0.7, easing: "ease-in-out" },
      { translate: "0px 0px" },
    ],
  }),
  drawn("M13 20.5h7.5", 300, 80),
]);

/** Small on purpose: deleting is no party. */
export const AnimatedTrashIcon = /* @__PURE__ */ create("AnimatedTrashIcon", () => [
  // Round its hinge at the right end, and no further, or the handle leaves the icon's box.
  line(
    "M4.5 7h15M9 7V6a1.75 1.75 0 0 1 1.75-1.75h2.5A1.75 1.75 0 0 1 15 6v1",
    turn(20, 600, [19.5, 7]),
  ),
  // Open at the top, or it would have a second lid.
  closed("M5.75 7v10.25A3.75 3.75 0 0 0 9.5 21h5a3.75 3.75 0 0 0 3.75-3.75V7"),
  line("M10 11.5v5M14 11.5v5"),
]);

export const AnimatedCopyIcon = /* @__PURE__ */ create(
  "AnimatedCopyIcon",
  (): readonly IconPart[] => [
    line("M5.5 16.1A3 3 0 0 1 4 13.5V6a3 3 0 0 1 3-3h5.5a3 3 0 0 1 2.6 1.5"),
    {
      shape: "rect",
      attrs: { x: 8.5, y: 7.5, width: 11.5, height: 13.5, rx: 3 },
      fill: true,
      // As far as the back sheet, which it then covers line for line.
      motion: nudge(-4.5, -4.5, 650),
    },
  ],
);

export const AnimatedSaveIcon = /* @__PURE__ */ create("AnimatedSaveIcon", () => [
  closed(
    "M6.75 3h8.88a1.5 1.5 0 0 1 1.06.44l3.87 3.87A1.5 1.5 0 0 1 21 8.37v8.88A3.75 3.75 0 0 1 17.25 21H6.75A3.75 3.75 0 0 1 3 17.25V6.75A3.75 3.75 0 0 1 6.75 3z",
  ),
  line("M7.5 21v-5A1.5 1.5 0 0 1 9 14.5h6a1.5 1.5 0 0 1 1.5 1.5v5"),
  line("M8 3v3.75a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V3", {
    duration: 500,
    keyframes: [
      { translate: "0px 0px", easing: "ease-in" },
      { translate: "0px 1.5px", offset: 0.3 },
      // It locks: it stays down for a moment.
      { translate: "0px 1.5px", offset: 0.6, easing: "ease-out" },
      { translate: "0px 0px" },
    ],
  }),
]);

export const AnimatedSearchIcon = /* @__PURE__ */ create(
  "AnimatedSearchIcon",
  (): readonly IconPart[] => {
    /** Once round a circle of 2.5 units, whose lower right end is the place it rests at. */
    const round: IconMotion = {
      duration: 800,
      easing: "ease-in-out",
      keyframes: [
        "0 0",
        "-.9 .4",
        "-1.8 0",
        "-2.1 -.9",
        "-1.8 -1.8",
        "-.9 -2.1",
        "0 -1.8",
        ".4 -.9",
        "0 0",
      ].map((place) => ({ translate: place.replace(/(\S+) (\S+)/, "$1px $2px") })),
    };
    return [
      { shape: "circle", attrs: { cx: 10.5, cy: 10.5, r: 7 }, fill: true, motion: round },
      line("M15.5 15.5 21 21", round),
    ];
  },
);

export const AnimatedFilterIcon = /* @__PURE__ */ create("AnimatedFilterIcon", () => {
  /** Two halves from the middle outwards, so that one dash makes both shorter at once. */
  const row = (y: number, half: number, delay: number) =>
    line(`M12 ${y}H${12 - half}M12 ${y}H${12 + half}`, {
      duration: 450,
      delay,
      easing: "ease-in-out",
      keyframes: [1, 0.5, 1].map((share) => ({ strokeDasharray: `${half * share}px 40px` })),
    });
  return [row(6.5, 9, 0), row(12, 5.5, 100), row(17.5, 2, 200)];
});

export const AnimatedSettingsIcon = /* @__PURE__ */ create(
  "AnimatedSettingsIcon",
  (): readonly IconPart[] => [
    closed(
      "M10.31 5.21l.24-2.35h2.9l.24 2.35A7 7 0 0 1 15.61 6l1.83-1.48 2.04 2.04L18 8.39a7 7 0 0 1 .79 1.92l2.35.24v2.9l-2.35.24A7 7 0 0 1 18 15.61l1.48 1.83-2.04 2.04L15.61 18a7 7 0 0 1-1.92.79l-.24 2.35h-2.9l-.24-2.35A7 7 0 0 1 8.39 18l-1.83 1.48-2.04-2.04L6 15.61a7 7 0 0 1-.79-1.92l-2.35-.24v-2.9l2.35-.24A7 7 0 0 1 6 8.39L4.52 6.56l2.04-2.04L8.39 6a7 7 0 0 1 1.92-.79z",
      // One tooth and no more: a gear that goes on says that something is being worked on.
      turnOn(45, 600),
    ),
    { shape: "circle", attrs: { cx: 12, cy: 12, r: 2.5 } },
  ],
);

export const AnimatedSlidersIcon = /* @__PURE__ */ create(
  "AnimatedSlidersIcon",
  (): readonly IconPart[] => {
    const [ms, r] = [800, 2.75];
    /** There, a short stay, and back. */
    const go = (poses: readonly [Keyframe, Keyframe]): IconMotion => ({
      duration: ms,
      easing: "ease-in-out",
      keyframes: [poses[0], { ...poses[1], offset: 0.4 }, { ...poses[1], offset: 0.6 }, poses[0]],
    });
    /** One rail from 3 to 21, with its knob at `from`. Each half ends where the knob begins. */
    const rail = (y: number, from: number, to: number): IconPart[] => {
      const half = (side: number, end: 1 | -1): IconPart => {
        const dash = (at: number) => ({
          strokeDasharray: `${Math.abs(at - side) - r}px 40px`,
        });
        return {
          shape: "path",
          attrs: { d: `M${side} ${y}h${18 * end}`, ...dash(from) },
          motion: go([dash(from), dash(to)]),
        };
      };
      return [
        half(3, 1),
        half(21, -1),
        {
          shape: "circle",
          attrs: { cx: from, cy: y, r },
          fill: true,
          motion: go([{ translate: "0px" }, { translate: `${to - from}px` }]),
        },
      ];
    };
    return [...rail(7.5, 15.25, 8.75), ...rail(16.5, 8.75, 15.25)];
  },
);

export const AnimatedMoreIcon = /* @__PURE__ */ create(
  "AnimatedMoreIcon",
  (): readonly IconPart[] =>
    [5, 12, 19].map((cx, index) => ({
      shape: "circle",
      attrs: { cx, cy: 12, r: 0.75, fill: "currentColor" },
      motion: { ...nudge(0, -3, 400), delay: index * 100 },
    })),
);
