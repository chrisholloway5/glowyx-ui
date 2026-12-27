import { forwardRef } from "react";
import { drawOn, type IconMotion, type IconPart, turn } from "../../lib/icon-parts.js";
import { AnimatedIcon, type AnimatedIconProps } from "./animated-icon.js";

/** What every icon here takes: all that AnimatedIcon does but the drawing, which each has itself. */
export type AnimatedFilesIconProps = Omit<AnimatedIconProps, "parts" | "mirror">;

/** Each call is marked as pure, so that an app carries only the icons it imports. */
function create(name: string, parts: () => readonly IconPart[]) {
  const drawing = parts();
  const icon = forwardRef<SVGSVGElement, AnimatedFilesIconProps>((props, ref) => (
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

/** A sheet whose corner is folded by so much more than at rest. */
const sheet = (more = 0) =>
  `M8.25 21.75a3 3 0 0 1-3-3V5.25a3 3 0 0 1 3-3h${5.38 - more}a1.5 1.5 0 0 1 1.06 .44l${3.62 + more} ${3.62 + more}a1.5 1.5 0 0 1 .44 1.06V18.75a3 3 0 0 1-3 3Z`;
const fold = "M12.75 5.25V7.5a.75.75 0 0 0 .75.75h2.25";
/** Without its lower corner, where a sign stands. */
const cut =
  "M12.94 21.75H8.25a3 3 0 0 1-3-3V5.25a3 3 0 0 1 3-3h5.38a1.5 1.5 0 0 1 1.06.44l3.62 3.62a1.5 1.5 0 0 1 .44 1.06v5.38";
/** The sign in the corner. It shrinks and comes back a little too large. */
const plus = () =>
  line("M15.75 18.75h6m-3-3v6", {
    duration: 450,
    origin: [18.75, 18.75],
    keyframes: [
      { scale: "1", easing: "ease-in" },
      { scale: "0.3", offset: 0.35, easing: "ease-out" },
      { scale: "1.12", offset: 0.75, easing: "ease-in-out" },
      { scale: "1" },
    ],
  });

export const AnimatedFileIcon = /* @__PURE__ */ create("AnimatedFileIcon", () => {
  const folds = (rest: Keyframe, more: Keyframe): IconMotion => ({
    duration: 450,
    keyframes: [
      { ...rest, easing: "ease-out" },
      { ...more, offset: 0.4, easing: "ease-in-out" },
      { ...rest },
    ],
  });
  return [
    // Older browsers can't move the line of a path: there only the corner itself moves.
    closed(sheet(), folds({ d: `path("${sheet()}")` }, { d: `path("${sheet(1.5)}")` })),
    line(fold, folds({ translate: "0px 0px" }, { translate: "-1.25px 1.25px" })),
  ];
});

/** A line of text. It is written from where people begin to read, though the sheet isn't turned round. */
const text = (d: string, ms: number, delay?: number): IconPart => {
  const { attrs, ...part } = drawn(d, ms, delay);
  const turned = { "data-slot": "animated-icon-text", className: "origin-center rtl:-scale-x-100" };
  return { ...part, attrs: { ...attrs, ...turned } };
};

export const AnimatedFileTextIcon = /* @__PURE__ */ create("AnimatedFileTextIcon", () => [
  closed(sheet()),
  line(fold),
  text("M8.25 12.75h7.5", 250),
  text("M8.25 17.25h4.5", 180, 250),
]);

export const AnimatedFilePlusIcon = /* @__PURE__ */ create("AnimatedFilePlusIcon", () => [
  closed(cut),
  line(fold),
  plus(),
]);

export const AnimatedFileCheckIcon = /* @__PURE__ */ create("AnimatedFileCheckIcon", () => [
  closed(cut),
  line(fold),
  drawn("M15.75 19l2 2 4-4.5", 350),
]);

export const AnimatedFolderIcon = /* @__PURE__ */ create(
  "AnimatedFolderIcon",
  (): readonly IconPart[] => {
    // What the front hides of the folder while it is open: its lower half.
    const hidden = { strokeDasharray: "30.9px 60px", strokeDashoffset: "81px" };
    const whole = { strokeDasharray: "none", strokeDashoffset: "0px" };
    const shut = {
      x: "2.25px",
      y: "6.75px",
      width: "19.5px",
      height: "13.5px",
      rx: "3.75px",
      transform: "none",
    };
    return [
      closed(
        "M6 20.25A3.75 3.75 0 0 1 2.25 16.5V6.75a3 3 0 0 1 3-3H8.5a1.5 1.5 0 0 1 1.2.6l1.35 1.8a1.5 1.5 0 0 0 1.2.6H18a3.75 3.75 0 0 1 3.75 3.75v6A3.75 3.75 0 0 1 18 20.25Z",
        {
          duration: 500,
          keyframes: [
            { ...whole, offset: 0 },
            { ...hidden, offset: 0 },
            { ...hidden, offset: 1 },
            { ...whole, offset: 1 },
          ],
        },
      ),
      // Shut, it lies on the lines of the folder.
      {
        shape: "rect",
        attrs: { x: 2.25, y: 6.75, width: 19.5, height: 13.5, rx: 3.75, opacity: 0 },
        motion: {
          duration: 500,
          origin: [2.25, 20.25],
          keyframes: [
            { ...shut, opacity: 0, offset: 0 },
            { ...shut, opacity: 1, offset: 0, easing: "ease-out" },
            {
              x: "3px",
              y: "10.5px",
              width: "17px",
              height: "9.75px",
              rx: "2.25px",
              transform: "skewX(-12deg)",
              opacity: 1,
              offset: 0.45,
              easing: "ease-in-out",
            },
            { ...shut, opacity: 1, offset: 1 },
            { ...shut, opacity: 0, offset: 1 },
          ],
        },
      },
    ];
  },
);

export const AnimatedFolderPlusIcon = /* @__PURE__ */ create("AnimatedFolderPlusIcon", () => [
  closed(
    "M12.75 20.25H6A3.75 3.75 0 0 1 2.25 16.5V6.75a3 3 0 0 1 3-3H8.5a1.5 1.5 0 0 1 1.2.6l1.35 1.8a1.5 1.5 0 0 0 1.2.6H18a3.75 3.75 0 0 1 3.75 3.75v2.44",
    turn(-4, 450, [4, 20.25]),
  ),
  plus(),
]);

export const AnimatedArchiveIcon = /* @__PURE__ */ create("AnimatedArchiveIcon", () => [
  closed("M20.25 11.25v6a3 3 0 0 1-3 3H6.75a3 3 0 0 1-3-3v-6"),
  closed(
    "M2.25 5.25a1.5 1.5 0 0 1 1.5-1.5h16.5a1.5 1.5 0 0 1 1.5 1.5v1.5a1.5 1.5 0 0 1-1.5 1.5H3.75a1.5 1.5 0 0 1-1.5-1.5Z",
    {
      duration: 600,
      keyframes: [
        { translate: "0px 0px", easing: "ease-out" },
        { translate: "0px -1.75px", offset: 0.3 },
        { translate: "0px -1.75px", offset: 0.6, easing: "ease-in" },
        { translate: "0px 0px" },
      ],
    },
  ),
  // What was put in last sinks, and the next one comes in from above.
  line("M9.75 14.25h4.5", {
    duration: 600,
    keyframes: [
      { translate: "0px 0px", opacity: 1, easing: "ease-in" },
      { translate: "0px 3px", opacity: 0, offset: 0.25 },
      { translate: "0px -5px", opacity: 0, offset: 0.25 },
      { translate: "0px -4px", opacity: 1, offset: 0.4, easing: "ease-in-out" },
      { translate: "0px 0px", opacity: 1, offset: 0.8 },
      { translate: "0px 0px", opacity: 1 },
    ],
  }),
]);

export const AnimatedClipboardIcon = /* @__PURE__ */ create("AnimatedClipboardIcon", () => [
  closed(
    "M18.69 4.46A3.75 3.75 0 0 1 20.25 7.5V18a3.75 3.75 0 0 1-3.75 3.75h-9A3.75 3.75 0 0 1 3.75 18V7.5A3.75 3.75 0 0 1 5.31 4.46",
  ),
  closed(
    "M8.25 3.75a1.5 1.5 0 0 1 1.5-1.5h4.5a1.5 1.5 0 0 1 1.5 1.5 1.5 1.5 0 0 1-1.5 1.5H9.75a1.5 1.5 0 0 1-1.5-1.5Z",
    {
      duration: 450,
      keyframes: [
        { translate: "0px 0px", easing: "ease-out" },
        { translate: "0px -1px", offset: 0.35, easing: "ease-in" },
        { translate: "0px 1.25px", offset: 0.6, easing: "ease-out" },
        { translate: "0px 0px" },
      ],
    },
  ),
]);

export const AnimatedAttachmentIcon = /* @__PURE__ */ create("AnimatedAttachmentIcon", () => [
  drawn(
    "M10.4 5.74L4.56 11.57a4.5 4.5 0 0 0 6.37 6.37L20.3 8.57a2.25 2.25 0 0 0-3.19-3.18L7.74 14.76",
    550,
  ),
]);

export const AnimatedPrinterIcon = /* @__PURE__ */ create(
  "AnimatedPrinterIcon",
  (): readonly IconPart[] => [
    line("M6.75 8.25V3.75a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5v4.5", {
      duration: 600,
      origin: [12, 8.25],
      keyframes: [
        { scale: "1 1", easing: "ease-in-out" },
        { scale: "1 0.6", offset: 0.5, easing: "ease-in-out" },
        { scale: "1 1" },
      ],
    }),
    closed(
      "M2.25 11.25a3 3 0 0 1 3-3h13.5a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-1.5v-1.5a1.5 1.5 0 0 0-1.5-1.5H8.25a1.5 1.5 0 0 0-1.5 1.5v1.5H5.25a3 3 0 0 1-3-3Z",
    ),
    {
      shape: "circle",
      attrs: { cx: 17.25, cy: 11.25, r: 1, fill: "currentColor", stroke: "none" },
    },
    // What shows of the sheet below the machine. Its upper end is in the machine's own line.
    line("M6.75 17.25v3a1.5 1.5 0 0 0 1.5 1.5h7.5a1.5 1.5 0 0 0 1.5-1.5v-3", {
      duration: 600,
      keyframes: [
        { translate: "0px 0px", easing: "ease-in" },
        { translate: "0px -3px", offset: 0.25, easing: "ease-out" },
        { translate: "0px 0px" },
      ],
    }),
  ],
);
