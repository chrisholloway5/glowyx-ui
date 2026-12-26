"use client";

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
  "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7.5L7 20.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z";
const receiver =
  "M8.5 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-3.5l-5-2-2 2.5a13 13 0 0 1-6-6L10.5 8z";

export const AnimatedBellIcon = /* @__PURE__ */ create("AnimatedBellIcon", () => [
  closed("M6.5 9a5.5 5.5 0 0 1 11 0c0 5 2 7.5 2 7.5h-15s2-2.5 2-7.5z", swing(14, 700, [12, 3])),
  // The clapper: later than the bell, and further.
  line("M10 20a2.2 2.2 0 0 0 4 0", { ...swing(20, 700, [12, 3]), delay: 70 }),
]);

export const AnimatedMailIcon = /* @__PURE__ */ create(
  "AnimatedMailIcon",
  (): readonly IconPart[] => [
    { shape: "rect", attrs: { x: 3, y: 5, width: 18, height: 14, rx: 2 }, fill: true },
    line("M3.6 6.5 12 12.75l8.4-6.25", {
      duration: 600,
      easing: "ease-in-out",
      // The fold the flap turns at.
      origin: [12, 6.5],
      keyframes: [{ scale: "1 1" }, { scale: "1 0.4", offset: 0.45 }, { scale: "1 1" }],
    }),
  ],
);

export const AnimatedMessageIcon = /* @__PURE__ */ create("AnimatedMessageIcon", () => [
  closed(bubble, {
    duration: 450,
    // The end of its tail, which is where the words come from.
    origin: [7, 20.5],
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
    ...[8, 12, 16].map(
      (cx, index): IconPart => ({
        shape: "circle",
        attrs: { cx, cy: 10.5, r: 0.5, fill: "currentColor" },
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
  line("M20.5 3.5l-6 6M14.5 5v4.5H19", {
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
    { shape: "circle", attrs: { cx: 12, cy: 12, r: 3.75 } },
    {
      shape: "path",
      attrs: {
        d: "M15.75 8.25v4.9a2.625 2.625 0 0 0 5.25 0V12a9 9 0 1 0-4.5 7.8",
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
    { shape: "rect", attrs: { x: 3, y: 4, width: 18, height: 16, rx: 2 }, fill: true },
    line("M3 13h5l1.5 2.5h5L16 13h5"),
    // The sheet.
    line("M8 8.5h8", {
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
