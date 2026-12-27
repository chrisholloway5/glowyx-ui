import { forwardRef } from "react";
import {
  drawOn,
  type IconMotion,
  type IconPart,
  nudge,
  swing,
  turn,
} from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedCommunicationIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[], mirror = false) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedCommunicationIconProps>((props, ref) => (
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

const bubble =
  "M7.25 3.25h9.5A4.25 4.25 0 0 1 21 7.5v5a4.25 4.25 0 0 1-4.25 4.25h-3.9a.75.75 0 0 0-.53.22l-3.3 3.2a.75.75 0 0 1-1.27-.54v-2.38a.5.5 0 0 0-.5-.5A4.25 4.25 0 0 1 3 12.5v-5a4.25 4.25 0 0 1 4.25-4.25z";
const receiver =
  "M19.24 18.55c-3.72 3.72-8.49 2.12-12.2-1.59-3.71-3.71-5.31-8.48-1.59-12.2L6.51 3.7a1.5 1.5 0 0 1 2.12 0l2.47 2.48a1.5 1.5 0 0 1 0 2.12L9.87 9.54a1.5 1.5 0 0 0-.36 1.77c.53 1.23 1.95 2.65 3.18 3.18a1.5 1.5 0 0 0 1.77-.36l1.24-1.23a1.5 1.5 0 0 1 2.12 0l2.48 2.47a1.5 1.5 0 0 1 0 2.12z";

export const AnimatedBellIcon = /* @__PURE__ */ create("AnimatedBellIcon", () => [
  closed(
    "M6.25 9.25a5.75 5.75 0 0 1 11.5 0v2.9l1.35 2.4a1.5 1.5 0 0 1-1.3 2.2H6.2a1.5 1.5 0 0 1-1.3-2.2l1.35-2.4z",
    swing(14, 700, [12, 3]),
  ),
  // The clapper: later than the bell, and further.
  line("M10 20c.55.5 1.2.75 2 .75s1.45-.25 2-.75", { ...swing(20, 700, [12, 3]), delay: 70 }),
]);

export const AnimatedMailIcon = /* @__PURE__ */ create(
  "AnimatedMailIcon",
  (): readonly IconPart[] => [
    { shape: "rect", attrs: { x: 3, y: 4.5, width: 18, height: 15, rx: 3.75 }, fill: true },
    line("M6.75 9l4.38 3.13a1.5 1.5 0 0 0 1.74 0L17.25 9", {
      duration: 600,
      easing: "ease-in-out",
      // The fold the flap turns at.
      origin: [12, 9],
      keyframes: [{ scale: "1 1" }, { scale: "1 0.4", offset: 0.45 }, { scale: "1 1" }],
    }),
  ],
);

export const AnimatedMessageIcon = /* @__PURE__ */ create("AnimatedMessageIcon", () => [
  closed(bubble, {
    duration: 450,
    // The end of its tail, which is where the words come from.
    origin: [8, 20.25],
    keyframes: [
      { scale: "1", easing: "ease-out" },
      { scale: "0.8", offset: 0.3, easing: "ease-in-out" },
      { scale: "1.04", offset: 0.75, easing: "ease-in-out" },
      { scale: "1" },
    ],
  }),
]);

export const AnimatedMessageTypingIcon = /* @__PURE__ */ create(
  "AnimatedMessageTypingIcon",
  (): readonly IconPart[] => [
    closed(bubble),
    ...[7.5, 12, 16.5].map(
      (cx, index): IconPart => ({
        shape: "circle",
        // Without a line: Chromium leaves a hole in a circle whose line is wider than four times its radius.
        attrs: { cx, cy: 10, r: 1.25, fill: "currentColor", stroke: "none" },
        motion: { ...nudge(0, -2, 450), delay: index * 130 },
      }),
    ),
  ],
);

export const AnimatedPhoneIcon = /* @__PURE__ */ create("AnimatedPhoneIcon", () => [
  closed(receiver, {
    duration: 900,
    origin: [12, 12],
    // Two short bursts with a breath between them, as a telephone rings.
    keyframes: [0, 9, -9, 9, -9, 0, 0, 0, 9, -9, 9, -9, 0].map((angle) => ({
      rotate: `${angle}deg`,
    })),
  }),
]);

export const AnimatedPhoneIncomingIcon = /* @__PURE__ */ create("AnimatedPhoneIncomingIcon", () => [
  closed(receiver),
  line("M20.75 3.25l-5.5 5.5M15.25 4.25v4.5h4.5", {
    duration: 700,
    keyframes: [
      { translate: "0px 0px", opacity: 1, easing: "ease-in" },
      { translate: "-1px 1px", opacity: 0, offset: 0.25 },
      { translate: "2px -2px", opacity: 0, offset: 0.25, easing: "ease-out" },
      { translate: "0px 0px", opacity: 1 },
    ],
  }),
]);

export const AnimatedAtSignIcon = /* @__PURE__ */ create(
  "AnimatedAtSignIcon",
  (): readonly IconPart[] => [
    { shape: "circle", attrs: { cx: 12, cy: 12, r: 3.5 } },
    {
      shape: "path",
      attrs: {
        d: "M15.5 8.5v4.25a2.75 2.75 0 0 0 5.5 0V10.5A7.5 7.5 0 0 0 13.5 3h-3A7.5 7.5 0 0 0 3 10.5v3a7.5 7.5 0 0 0 7.5 7.5h5",
        pathLength: 100,
      },
      motion: drawOn(700),
    },
  ],
);

export const AnimatedMegaphoneIcon = /* @__PURE__ */ create(
  "AnimatedMegaphoneIcon",
  (): readonly IconPart[] => {
    const tilt = turn(-9, 800, [6, 13]);
    /** Only there while it moves: at rest the drawing is as plain as the others. */
    const sound = (d: string, delay: number): IconPart => ({
      shape: "path",
      attrs: { d, opacity: 0 },
      motion: {
        duration: 500,
        delay,
        easing: "ease-out",
        keyframes: [
          { opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { opacity: 1, offset: 0.65 },
          { opacity: 0 },
        ],
      },
    });
    return [
      closed(
        "M3 10.5A1.5 1.5 0 0 1 4.5 9h4l7.8-4.1a.8.8 0 0 1 1.2.7v11.8a.8.8 0 0 1-1.2.7L8.5 14h-4A1.5 1.5 0 0 1 3 12.5z",
        tilt,
      ),
      line("M6 14l.8 4.9a1.6 1.6 0 0 0 1.6 1.35 1.6 1.6 0 0 0 1.55-1.85l-.6-3.8", tilt),
      sound("M20.5 8l1.5-.85", 100),
      sound("M20.75 12h1.5", 200),
    ];
  },
);

export const AnimatedInboxIcon = /* @__PURE__ */ create(
  "AnimatedInboxIcon",
  (): readonly IconPart[] => [
    { shape: "rect", attrs: { x: 3, y: 3.75, width: 18, height: 16.5, rx: 3.75 }, fill: true },
    line(
      "M3 12.25h4.25a1.25 1.25 0 0 1 1.25 1.25v.25A2.25 2.25 0 0 0 10.75 16h2.5a2.25 2.25 0 0 0 2.25-2.25v-.25a1.25 1.25 0 0 1 1.25-1.25H21",
    ),
    // The sheet.
    line("M9 8.25h6", {
      duration: 650,
      keyframes: [
        { translate: "0px 0px", opacity: 1, easing: "ease-in" },
        { translate: "0px 4px", opacity: 0, offset: 0.3 },
        { translate: "0px -5px", opacity: 0, offset: 0.3, easing: "ease-in" },
        { translate: "0px 1px", opacity: 1, offset: 0.75, easing: "ease-out" },
        { translate: "0px 0px", opacity: 1 },
      ],
    }),
  ],
);

export const AnimatedReplyIcon = /* @__PURE__ */ create(
  "AnimatedReplyIcon",
  () => [
    line("M4 10h10a6 6 0 0 1 6 6v3M8.5 5.5 4 10l4.5 4.5", {
      duration: 650,
      easing: "ease-in-out",
      keyframes: [
        { translate: "0px" },
        { translate: "2px", offset: 0.35 },
        { translate: "-2px", offset: 0.65 },
        { translate: "0px" },
      ],
    }),
  ],
  true,
);
