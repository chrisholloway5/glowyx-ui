import { forwardRef } from "react";
import { drawOn, type IconMotion, type IconPart, nudge, pop, turn } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedTransferIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[], mirror = false) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedTransferIconProps>((props, ref) => (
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

const tray = "M3.5 14.5v2.25a3.75 3.75 0 0 0 3.75 3.75h9.5a3.75 3.75 0 0 0 3.75-3.75V14.5";
/** Open below, where the arrow goes in or out. */
const cloud = "M19 14.46a4 4 0 0 0-2.21-7.45 5.5 5.5 0 0 0-10.6.07A4 4 0 0 0 5 14.46";

/** Draws back by `back` units along the line, goes on by `x`, and comes to rest. */
const stride = (back: number, x: number): IconMotion => ({
  duration: 650,
  easing: "ease-in-out",
  keyframes: [
    { translate: "0px" },
    { translate: `${-back}px`, offset: 0.25 },
    { translate: `${x}px`, offset: 0.6 },
    { translate: "0px" },
  ],
});

/** Turns on to a place that looks like the first one, fast at first, so that it seems to slow down. */
const wheel = (degrees: number, ms: number): IconMotion => ({
  duration: ms,
  origin: [12, 12],
  easing: "cubic-bezier(0.35, 0.1, 0.3, 1)",
  keyframes: [{ rotate: "0deg" }, { rotate: `${degrees}deg` }],
});

export const AnimatedDownloadIcon = /* @__PURE__ */ create("AnimatedDownloadIcon", () => [
  line("M12 3.5v11.75M7.5 10.75l4.5 4.5 4.5-4.5", nudge(0, 2.5, 550)),
  // It gives when the arrow lands.
  line(tray, { ...nudge(0, 1, 350), delay: 170 }),
]);

export const AnimatedUploadIcon = /* @__PURE__ */ create("AnimatedUploadIcon", () => [
  line("M12 15.25V3.5M7.5 8 12 3.5 16.5 8", {
    duration: 600,
    easing: "ease-in-out",
    keyframes: [
      { translate: "0px 0px" },
      { translate: "0px 1.5px", offset: 0.25 },
      { translate: "0px -2.25px", offset: 0.6 },
      { translate: "0px 0px" },
    ],
  }),
  line(tray),
]);

export const AnimatedCloudDownloadIcon = /* @__PURE__ */ create("AnimatedCloudDownloadIcon", () => [
  closed(cloud),
  line("M12 11v9.5M8 16.5l4 4 4-4", nudge(0, 2.25, 600)),
]);

export const AnimatedCloudUploadIcon = /* @__PURE__ */ create("AnimatedCloudUploadIcon", () => [
  closed(cloud),
  line("M12 21v-9.5M8 15.5l4-4 4 4", nudge(0, -2.25, 600)),
]);

export const AnimatedSendIcon = /* @__PURE__ */ create(
  "AnimatedSendIcon",
  () => {
    // Out at one corner and in at the other. An svg cuts off what leaves its box, so nobody sees it
    // pass over the word beside it.
    const fly: IconMotion = {
      duration: 800,
      keyframes: [
        { translate: "0px 0px", easing: "ease-in" },
        { translate: "24px -24px", offset: 0.45 },
        { translate: "-24px 24px", offset: 0.45, easing: "ease-out" },
        { translate: "0px 0px" },
      ],
    };
    return [
      closed(
        "M19.26 3.14a1.25 1.25 0 0 1 1.6 1.6L15.65 19.3a1.5 1.5 0 0 1-2.74.19l-2.69-5.08a1.5 1.5 0 0 0-.63-.63l-5.08-2.69A1.5 1.5 0 0 1 4.7 8.35z",
        fly,
      ),
      line("M10 14l4.25-4.25", fly),
    ];
  },
  true,
);

export const AnimatedShareIcon = /* @__PURE__ */ create(
  "AnimatedShareIcon",
  (): readonly IconPart[] => {
    const point = (cx: number, cy: number, r: number, delay: number): IconPart => ({
      shape: "circle",
      attrs: { cx, cy, r },
      fill: true,
      motion: { ...pop(1.2, 350, [cx, cy]), delay },
    });
    const way = (d: string): IconPart => ({
      shape: "path",
      attrs: { d, pathLength: 100 },
      motion: drawOn(250, 200),
    });
    return [
      // What is shared is the large one, and those who get it are small.
      point(6.25, 12, 3.5, 0),
      way("M9.36 10.38l7.39-3.84"),
      way("M9.36 13.62l7.39 3.84"),
      point(18.75, 5.5, 2.25, 420),
      point(18.75, 18.5, 2.25, 420),
    ];
  },
  true,
);

export const AnimatedImportIcon = /* @__PURE__ */ create(
  "AnimatedImportIcon",
  () => [
    line(
      "M8 7.25v-.5A3.75 3.75 0 0 1 11.75 3h5.5A3.75 3.75 0 0 1 21 6.75v10.5A3.75 3.75 0 0 1 17.25 21h-5.5A3.75 3.75 0 0 1 8 17.25v-.5",
    ),
    line("M3 12h12.5M11.5 8l4 4-4 4", stride(1.5, 2)),
  ],
  true,
);

export const AnimatedExportIcon = /* @__PURE__ */ create(
  "AnimatedExportIcon",
  () => [
    line(
      "M14 7.25v-.5A3.75 3.75 0 0 0 10.25 3h-3.5A3.75 3.75 0 0 0 3 6.75v10.5A3.75 3.75 0 0 0 6.75 21h3.5A3.75 3.75 0 0 0 14 17.25v-.5",
    ),
    line("M8 12h12.5M16.5 8l4 4-4 4", stride(1.5, 2)),
  ],
  true,
);

export const AnimatedRefreshIcon = /* @__PURE__ */ create("AnimatedRefreshIcon", () => [
  line("M17.3 17.3A7.5 7.5 0 1 1 19.5 12M17 9.5l2.5 2.5L22 9.5", wheel(360, 900)),
]);

export const AnimatedSyncIcon = /* @__PURE__ */ create("AnimatedSyncIcon", () => [
  line(
    "M5.66 9.04A7 7 0 0 1 19 12M16.25 9.25 19 12l2.75-2.75M18.34 14.96A7 7 0 0 1 5 12M7.75 14.75 5 12l-2.75 2.75",
    wheel(180, 700),
  ),
]);

export const AnimatedUndoIcon = /* @__PURE__ */ create(
  "AnimatedUndoIcon",
  () => [line("M4 8.5h11a5.5 5.5 0 0 1 0 11H8M8.5 4 4 8.5 8.5 13", turn(-40, 650, [12, 12]))],
  true,
);

export const AnimatedRedoIcon = /* @__PURE__ */ create(
  "AnimatedRedoIcon",
  () => [line("M20 8.5H9a5.5 5.5 0 0 0 0 11h7M15.5 4 20 8.5 15.5 13", turn(40, 650, [12, 12]))],
  true,
);
