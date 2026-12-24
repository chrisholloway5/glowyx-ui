/** effect-lines.css: fourteen edges for boxes, drawn in pseudo-elements, and six rules between things. */
import { FORCED, inRtl, type Sheet, type Styles } from "./sheet.ts";

const LINE = "var(--glowyx-line, 1px)";
const times = (count: number) => `calc(${LINE} * ${count})`;
const paint = (own: string) => `var(--glowyx-edge-color, ${own})`;
/** The border's colour with some of the text's, for a line that is mostly gaps. */
const stronger = (share: number) =>
  `color-mix(in oklab, var(--border), var(--foreground) ${share}%)`;
const flat = (colour: string) => `linear-gradient(${colour} 0 0)`;

/** The corner of the box. A pseudo-element can take it over, but not reckon with it: see `corner`. */
const R = "var(--glowyx-edge-corner)";

/**
 * Dashes that turn a corner need its radius as a number. It is the card's, or that of the class for a
 * corner beside it, or what the app says.
 */
function corner(): Styles {
  const given = (own: string) => ({
    "--glowyx-edge-corner": `var(--glowyx-edge-radius, ${own})`,
  });
  const steps = {
    none: "0px",
    sm: "calc(var(--radius) * 0.75)",
    md: "calc(var(--radius) * 0.875)",
    lg: "var(--radius)",
    "2xl": "var(--radius-2xl, 1rem)",
  };
  return {
    ...given("calc(var(--radius) * 1.25)"),
    ...Object.fromEntries(
      Object.entries(steps).map(([name, own]) => [`&:where(.rounded-${name})`, given(own)]),
    ),
  };
}

/** Boxes that cut off what lies outside their padding, and so a line in place of their border. */
const CUTS = [".overflow-hidden", ".overflow-clip", ".overflow-auto", ".overflow-x-auto"]
  .concat(".overflow-y-auto")
  .join(", ");

/** A printer leaves backgrounds out, and with them the line, whose box has lost its border to it. */
const ON_PAPER: Styles = { "print-color-adjust": "exact" };

/** What every pseudo-element here is: over the box, and out of the way of every press. */
const over: Styles = {
  content: '""',
  position: "absolute",
  "box-sizing": "border-box",
  "border-radius": "inherit",
  "pointer-events": "none",
  ...ON_PAPER,
};
const OVER = "var(--glowyx-edge-over)";
const outside = `calc(-1 * ${OVER})`;

/**
 * The box itself. A border of its own lies outside what a pseudo-element measures from, so the line moves
 * out by its width. `relative` has no specificity here: a box that is `absolute` or `sticky` stays so.
 */
const host: Styles = {
  ":where(&)": { position: "relative" },
  "--glowyx-edge-over": "var(--glowyx-edge-out, 0px)",
  [`&:where(.border:not(${CUTS}))`]: { "--glowyx-edge-over": "var(--glowyx-edge-out, 1px)" },
};

/**
 * The line takes the place of a border that is there. The border keeps its room and loses its colour.
 * An input has no pseudo-elements, so it keeps the border it has.
 */
const inPlaceOfBorder: Styles = {
  "&:where(:not(input, textarea, select, img, video, iframe))": { "border-color": "transparent" },
};

/** With forced colours the browser's own line, in the colour of text. */
const plain = (line: Styles = { border: "1px solid CanvasText" }): Styles => ({
  [FORCED]: {
    "&::before": { content: "none" },
    "&::after": { background: "none", mask: "none", padding: "0", outline: "none", ...line },
  },
});

/** Leaves of a filled pseudo-element only a ring as wide as its padding, which follows the corner. */
const ring = (width: string): Styles => ({
  padding: width,
  mask: `${flat("#000")} content-box exclude, ${flat("#000")}`,
});

/** The same ring, and of it only what lies within `reach` of the sides that are named. */
function ringNear(width: string, reach: string, both: boolean): Styles {
  const windows = ["to right", ...(both ? ["to bottom"] : [])].map(
    (to) => `linear-gradient(${to}, #000 ${reach}, #0000 0 calc(100% - ${reach}), #000 0)`,
  );
  const layers = (each: string, ring: string, inner: string) =>
    [...windows.map(() => each), ring, inner].join(", ");
  // One by one: with a variable inside, `mask` isn't put into the words of a Chrome before 120, and
  // without a mask the line would be a plate over the whole box.
  return {
    padding: width,
    "mask-image": [...windows, flat("#000"), flat("#000")].join(", "),
    "mask-origin": layers("border-box", "border-box", "content-box"),
    "mask-clip": layers("border-box", "border-box", "content-box"),
    "mask-composite": layers("intersect", "exclude", "add"),
  };
}

const withRing = (width: string, background: string, more: Styles = {}): Styles => ({
  ...host,
  "&::after": { ...over, inset: outside, ...ring(width), background },
  ...more,
});

const corners = [
  { x: "0", y: "0" },
  { x: "100%", y: "0" },
  { x: "0", y: "100%" },
  { x: "100%", y: "100%" },
] as const;
const other = (side: "0" | "100%") => (side === "0" ? "100%" : "0");

/** Three dashes or dots turn each corner, and a whole number of them stands on each side. */
const PER_CORNER = 3;

interface Dashes {
  /** How thick the line is. */
  width: string;
  /** The length of a dash and its gap. */
  period: string;
  /** How far inside the edge it runs. */
  inset?: string;
  colour: string;
}

/** The parts of a dashed or dotted line that both kinds share: a pseudo-element for each pair of sides. */
function broken(
  { width, period, inset }: Dashes,
  tile: (along: "x" | "y") => string,
  cornerLayers: readonly string[],
  mask?: string,
): Styles {
  const [x, y] = [tile("x"), tile("y")];
  const edge = inset ? `calc(${inset} - ${OVER})` : outside;
  const turn = "var(--glowyx-edge-turn)";
  return {
    ...host,
    ...corner(),
    "--glowyx-edge-turn": inset ? `max(0px, ${R} - ${inset})` : R,
    "&::before": {
      ...over,
      "border-radius": turn,
      inset: edge,
      padding: `0 ${turn}`,
      background: [
        `${x} 0 0 / ${period} ${width} round no-repeat content-box`,
        `${x} 0 100% / ${period} ${width} round no-repeat content-box`,
        ...cornerLayers,
      ].join(", "),
      ...(mask && { mask }),
    },
    "&::after": {
      ...over,
      "border-radius": turn,
      inset: edge,
      padding: `${turn} 0`,
      background: [
        `${y} 0 0 / ${width} ${period} no-repeat round content-box`,
        `${y} 100% 0 / ${width} ${period} no-repeat round content-box`,
      ].join(", "),
    },
  };
}

const TURN = "var(--glowyx-edge-turn)";

function dashes(line: Dashes, share: number): Styles {
  const { width, colour } = line;
  const gap = (1 - share) / 2;
  const at = (part: number, unit: string, whole: number) =>
    `${Math.round(part * whole * 1000) / 1000}${unit}`;
  const stops = (unit: string, whole: number) =>
    `#0000 ${at(gap, unit, whole)}, ${colour} 0 ${at(1 - gap, unit, whole)}, #0000 0`;
  const angle = 90 / PER_CORNER;
  const turned = corners.map(
    ({ x, y }) =>
      `repeating-conic-gradient(from 0deg at ${other(x)} ${other(y)}, ${stops("deg", angle)} ${angle}deg) ${x} ${y} / ${TURN} ${TURN} no-repeat border-box`,
  );
  const arcs = corners.map(
    ({ x, y }) =>
      `radial-gradient(circle at ${other(x)} ${other(y)}, #0000 calc(${TURN} - ${width} - 0.25px), #000 calc(${TURN} - ${width} + 0.25px) calc(${TURN} - 0.25px), #0000 calc(${TURN} + 0.25px)) ${x} ${y} / ${TURN} ${TURN} no-repeat border-box`,
  );
  return broken(
    line,
    (along) => `linear-gradient(${along === "x" ? "90deg" : "180deg"}, ${stops("%", 100)})`,
    turned,
    [
      ...arcs,
      // Only as high as the line, or a seam of the corners' dashes would show beside them.
      `${flat("#000")} 0 0 / 100% ${width} no-repeat content-box`,
      `${flat("#000")} 0 100% / 100% ${width} no-repeat content-box`,
    ].join(", "),
  );
}

function dots(line: Dashes): Styles {
  const { width, colour } = line;
  const half = `calc(${width} / 2)`;
  const dot = (at: string) =>
    `radial-gradient(circle at ${at}, ${colour} calc(${half} - 0.25px), #0000 calc(${half} + 0.25px))`;
  const angles = Array.from(
    { length: PER_CORNER },
    (_, i) => ((i + 0.5) * Math.PI) / 2 / PER_CORNER,
  );
  const turned = corners.flatMap(({ x, y }) =>
    angles.map((angle) => {
      const place = (side: "0" | "100%", part: number) => {
        const far = `(${TURN} - ${half}) * ${Math.round(part * 10000) / 10000}`;
        return side === "0" ? `calc(${TURN} - ${far})` : `calc(${far})`;
      };
      return `${dot(`${place(x, Math.cos(angle))} ${place(y, Math.sin(angle))}`)} ${x} ${y} / ${TURN} ${TURN} no-repeat border-box`;
    }),
  );
  return broken(line, () => dot("50% 50%"), turned);
}

const LIGHTS =
  "var(--glowyx-gradient-line, linear-gradient(135deg in oklab, var(--glow-1), var(--glow-2), var(--glow-3)))";
const MAIN = paint("var(--primary)");

/** A bar along one side. The box's own corner cuts it, so it ends as the box does. */
function bar(position: string, size: string, side: string): Styles {
  return {
    ...host,
    "&::after": {
      ...over,
      inset: outside,
      background: `${flat(MAIN)} ${position} / ${size} no-repeat`,
    },
    ...plain({ border: "0", [side]: `${times(4)} solid CanvasText` }),
  };
}

/** A frame inside the edge whose corners are cut out in a round, as on an old ticket. */
function notched(): Styles {
  const cut = "10px";
  const colour = paint(stronger(30));
  const arcs = corners.map(
    ({ x, y }) =>
      `radial-gradient(circle at ${x} ${y}, #0000 calc(${cut} - ${LINE} - 0.25px), ${colour} calc(${cut} - ${LINE} + 0.25px) calc(${cut} - 0.25px), #0000 calc(${cut} + 0.25px)) ${x} ${y} / ${cut} ${cut} no-repeat`,
  );
  const long = `calc(100% - 2 * ${cut})`;
  const sides = [
    `50% 0 / ${long} ${LINE}`,
    `50% 100% / ${long} ${LINE}`,
    `0 50% / ${LINE} ${long}`,
    `100% 50% / ${LINE} ${long}`,
  ].map((place) => `${flat(colour)} ${place} no-repeat`);
  return {
    ...host,
    "&::after": {
      ...over,
      inset: "6px",
      "border-radius": "0",
      background: [...arcs, ...sides].join(", "),
    },
    ...plain(),
  };
}

const edges = (): Record<string, Styles> => ({
  gradient: withRing(times(2), LIGHTS, { ...inPlaceOfBorder, ...plain() }),
  "gradient-soft": withRing(
    LINE,
    "linear-gradient(135deg in oklab, color-mix(in oklab, var(--glow-1) 75%, var(--border)), var(--border) 38% 62%, color-mix(in oklab, var(--glow-2) 60%, var(--border)))",
    { ...inPlaceOfBorder, ...plain() },
  ),
  "shine-top": withRing(
    LINE,
    `radial-gradient(ellipse 55% 4rem at 50% 0, ${paint("var(--glow-1)")}, #0000)`,
    plain(),
  ),
  double: {
    ...host,
    "&::after": { ...over, inset: outside, border: `${times(3)} double ${paint(stronger(24))}` },
    ...inPlaceOfBorder,
    ...plain({ border: "3px double CanvasText" }),
  },
  inset: {
    ...host,
    // An outline drawn inwards takes a smaller corner by itself, so both lines stay parallel.
    "&::after": {
      ...over,
      inset: "0",
      outline: `${LINE} solid ${paint(stronger(24))}`,
      "outline-offset": "-6px",
    },
    ...plain(),
  },
  dashed: {
    ...dashes({ width: times(2), period: "11px", colour: paint(stronger(26)) }, 0.56),
    ...inPlaceOfBorder,
    ...plain({ border: "1px dashed CanvasText" }),
  },
  stitched: {
    ...dashes(
      { width: times(2), period: "11px", inset: "5px", colour: paint("var(--glow-2)") },
      0.62,
    ),
    ...plain({ border: "1px dashed CanvasText" }),
  },
  dotted: {
    ...dots({ width: times(3), period: "9px", colour: paint(stronger(46)) }),
    ...inPlaceOfBorder,
    ...plain({ border: "2px dotted CanvasText" }),
  },
  corners: {
    ...host,
    ...corner(),
    "&::after": {
      ...over,
      inset: outside,
      ...ringNear(times(2), `calc(${R} * 0.6 + 12px)`, true),
      background: paint("color-mix(in oklab, var(--foreground) 72%, var(--card))"),
    },
    ...plain(),
  },
  brackets: {
    ...host,
    ...corner(),
    "&::after": {
      ...over,
      inset: outside,
      ...ringNear(times(2), `calc(${R} * 0.5 + 10px)`, false),
      background: paint("color-mix(in oklab, var(--foreground) 72%, var(--card))"),
    },
    ...inPlaceOfBorder,
    ...plain(),
  },
  "thick-start": {
    ...bar("0 0", `${times(4)} 100%`, "border-inline-start"),
    ...inRtl({ "&::after": { "background-position": "100% 0" } }),
  },
  "thick-top": bar("0 0", `100% ${times(4)}`, "border-top"),
  notched: notched(),
  hatched: withRing(
    "7px",
    `repeating-linear-gradient(-45deg, ${paint(stronger(26))} 0 ${times(1.5)}, #0000 0 6px)`,
    { ...inPlaceOfBorder, ...plain() },
  ),
});

const UPRIGHT = ':where([aria-orientation="vertical"], [data-orientation="vertical"])';

/** A line that divides: an `<hr>` or a Separator, lying, and upright where that makes sense. */
function rule(
  thick: string,
  lying: (to: string) => string,
  upright = true,
  more: Styles = {},
  moreUpright: Styles = {},
): Styles {
  return {
    border: "0",
    ...ON_PAPER,
    "background-color": "transparent",
    "background-image": lying("to right"),
    [upright ? `&:not(${UPRIGHT})` : "&"]: { height: thick },
    ...more,
    ...(upright && {
      [`&${UPRIGHT}`]: {
        width: thick,
        "background-image": lying("to bottom"),
        ...moreUpright,
      },
    }),
    [FORCED]: {
      background: "CanvasText",
      [upright ? `&:not(${UPRIGHT})` : "&"]: { height: "1px" },
      ...(upright && { [`&${UPRIGHT}`]: { width: "1px" } }),
    },
  };
}

const RULE = paint(stronger(26));

/** Two bows, one up and one down, on a tile of 20 by 8 pixels. */
function wave(): Styles {
  const bow = (at: string) =>
    `radial-gradient(circle at ${at}, #0000 4.75px, ${RULE} 5.25px, ${RULE} 5.7px, #0000 6.2px)`;
  return rule("8px", () => `${bow("25% 6.22px")}, ${bow("75% -2.22px")}`, false, {
    "background-position": "0 0, 0 100%",
    "background-size": "20px 4px",
    "background-repeat": "round no-repeat",
  });
}

function notch(): Styles {
  const slope = (angle: string) =>
    `linear-gradient(${angle}, #0000 calc(50% - 0.75px), ${RULE} calc(50% - 0.25px) calc(50% + 0.25px), #0000 calc(50% + 0.75px))`;
  return rule(
    "8px",
    () => [slope("45deg"), slope("-45deg"), flat(RULE), flat(RULE)].join(", "),
    false,
    {
      "background-position": "calc(50% - 4px) 0, calc(50% + 4px) 0, 0 0, 100% 0",
      "background-size": `8px 8px, 8px 8px, calc(50% - 7.5px) ${LINE}, calc(50% - 7.5px) ${LINE}`,
      "background-repeat": "no-repeat",
    },
  );
}

const rules = (): Record<string, Styles> => ({
  fade: rule(LINE, (to) => `linear-gradient(${to}, #0000, ${RULE} 30% 70%, #0000)`),
  "fade-start": {
    ...rule(LINE, (to) => `linear-gradient(${to}, ${RULE} 20%, #0000)`),
    ...inRtl(
      { "background-image": `linear-gradient(to left, ${RULE} 20%, #0000)` },
      `:not(${UPRIGHT})`,
    ),
  },
  double: rule(times(4), (to) => {
    const across = to === "to right" ? "to bottom" : "to right";
    return `linear-gradient(${across}, ${RULE} ${LINE}, #0000 0 calc(100% - ${LINE}), ${RULE} 0)`;
  }),
  dots: rule(
    times(3),
    () => {
      const half = `calc(${times(3)} / 2)`;
      return `radial-gradient(circle, ${paint(stronger(46))} calc(${half} - 0.25px), #0000 calc(${half} + 0.25px))`;
    },
    true,
    {
      "background-size": `10px ${times(3)}`,
      "background-repeat": "round no-repeat",
    },
    { "background-size": `${times(3)} 10px`, "background-repeat": "no-repeat round" },
  ),
  wave: wave(),
  notch: notch(),
});

export const lines = (): Sheet => {
  const all = { edge: edges(), rule: rules() };
  return {
    id: "effect-lines",
    about: `Fourteen edges for boxes, \`edge-<name>\`: ${Object.keys(all.edge).join(", ")}.
Six rules between things, \`rule-<name>\`, for an hr or a Separator: ${Object.keys(all.rule).join(", ")}.

In the package it is glowyx-ui/themes/effect-lines.css, for after theme.css, and without Tailwind
glowyx-ui/themes/plain/effect-lines.css.

--glowyx-edge-color, --glowyx-line (the width) and --glowyx-edge-radius (the corner) change them.
An edge is drawn over the box in ::before and ::after, so the box keeps its size.
Written by scripts/theme/effects/write.ts from lines.ts. Don't edit it.`,
    classes: Object.fromEntries(
      Object.entries(all).flatMap(([kind, list]) =>
        Object.entries(list).map(([name, styles]) => [`${kind}-${name}`, styles]),
      ),
    ),
  };
};
