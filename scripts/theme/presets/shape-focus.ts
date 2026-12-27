/** preset-focus.css: five ways to show what has the focus. */
import { inside, type ShapeSheet, usage } from "./shape-sheet.ts";

/** Fixed colours. One of the light and the dark one stands out from any surface, by day and by night. */
export const DARK = "#0b0c0c";
export const LIGHT = "#fff";
export const YELLOW = "#fd0";

const WIDTH = "(length:--glowyx-ring-width";

/**
 * When a component shows its ring: the words in front of its class, and the same as a selector. By the
 * variable that gives every ring its width they are found, so a class of the app's own is left alone.
 */
export const states: Readonly<Record<string, string>> = {
  "focus-visible": ":focus-visible",
  focus: ":focus",
  "focus-within": ":focus-within",
  "data-focused": "[data-focused]",
  "has-focus-visible": ":has(:focus-visible)",
  "has-[:focus-visible]": ":has(:focus-visible)",
  "has-[>:focus-visible]": ":has(>:focus-visible)",
  "has-[>input:focus-visible]": ":has(>input:focus-visible)",
  "has-[button:focus-visible]": ":has(button:focus-visible)",
  "has-[input:focus-visible]": ":has(input:focus-visible)",
  "has-[textarea:focus-visible]": ":has(textarea:focus-visible)",
  "peer-focus-visible": ":is(.peer:focus-visible~*)",
};

const ringed = `:is(${Object.entries(states)
  .map(([words, state]) => `[class*="${words}:ring-${WIDTH}"]${state}`)
  .join(",\n")})`;
/** Links and other words draw an outline, as the shadow of a line that wraps has gaps. */
const outlined = `[class*="focus-visible:outline-${WIDTH}"]:focus-visible`;

const small = ':is([role="checkbox"], [role="radio"], [role="switch"])';

/** The shadows of the element itself, with the lines of the style where its ring would be, and the glow. */
const shadow = (lines: string) =>
  `box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), ${lines}, var(--tw-shadow), 0 0 14px 5px color-mix(in oklab, var(--ring) var(--glowyx-focus-glow, 0%), transparent);`;
const ring = "var(--tw-ring-offset-shadow), var(--tw-ring-shadow)";

const others = ["ring", "double", "inset", "glow"].map((name) => `.focus-style-${name}`);
const changed = inside(
  ...["double", "block", "inset", "glow"].map((name) => `focus-style-${name}`),
);

export const focus: ShapeSheet = {
  id: "preset-focus",
  about: `Five ways to show what has the focus, on the page or on a part of it: \`focus-style-ring\`, which is the
default and takes a part back to it, \`focus-style-double\`, \`focus-style-block\`, \`focus-style-inset\` and
\`focus-style-glow\`. Each shows where the ring is by itself, and only there.

${usage("preset-focus", "shape-focus.ts")}`,
  classes: {
    "focus-style-ring": {},
    "focus-style-double": {
      "glowyx-focus-lines": `0 0 0 2px ${LIGHT}, 0 0 0 4px ${DARK}`,
      "glowyx-focus-lines-inside": `inset 0 0 0 2px ${DARK}, inset 0 0 0 4px ${LIGHT}`,
      "glowyx-focus-lines-text": `0 0 0 2px ${LIGHT}, 0 0 0 4px ${DARK}`,
      "glowyx-focus-text-ring": "transparent",
    },
    "focus-style-block": {
      "glowyx-focus-lines": `0 0 0 2px ${DARK}, 0 0 0 5px ${YELLOW}, 0 4px 0 5px ${DARK}`,
      "glowyx-focus-lines-inside": `inset 0 0 0 3px ${YELLOW}, inset 0 -4px 0 3px ${DARK}, inset 0 0 0 5px ${DARK}`,
      "glowyx-focus-lines-text": `0 0 0 2px ${YELLOW}, 0 4px 0 2px ${DARK}`,
      "glowyx-focus-text-ring": "transparent",
    },
    "focus-style-inset": {
      "glowyx-focus-lines": `inset 0 0 0 5px ${LIGHT}`,
      "glowyx-focus-lines-inside": `inset 0 0 0 5px ${LIGHT}`,
      "glowyx-focus-lines-small": `0 0 0 2px ${LIGHT}, 0 0 0 4px ${DARK}`,
      "glowyx-focus-line": `2px solid ${DARK}`,
    },
    "focus-style-glow": { "glowyx-focus-glow": "55%" },
  },
  // In no layer and after styles.css, so that they win over the component's own classes. A variable
  // without a value gives what those say, so a part can take the default back. Forced colours have the
  // system's own outline, and none of this.
  rules: `@media (forced-colors: none) {
${ringed}${changed} {
${shadow(`var(--glowyx-focus-lines, ${ring})`)}
outline: var(--glowyx-focus-line, none);
outline-offset: -2px;
}

/* What draws its ring inside, because its box would cut it, does so in every style. */
${ringed}[class*="ring-inset"]${changed} {
${shadow(`var(--glowyx-focus-lines-inside, ${ring})`)}
}

/* Two lines inside a box of 16px would hide its tick. */
${ringed}${small}:not([class*="ring-inset"])${changed} {
${shadow(`var(--glowyx-focus-lines-small, var(--glowyx-focus-lines, ${ring}))`)}
outline: none;
}

/* Links and other words. */
${outlined}${changed} {
${shadow("var(--glowyx-focus-lines-text, 0 0 #0000)")}
outline-color: var(--glowyx-focus-text-ring, var(--ring));
}

${outlined}[class*="-outline-offset-["]${changed} {
${shadow("var(--glowyx-focus-lines-inside, 0 0 #0000)")}
}

/* The fill is for what says nothing by its own: a button and a link. */
.focus-style-block :is([data-slot="button"], a[class*="ring-${WIDTH}"], :is(a, button)[class*="outline-${WIDTH}"]):focus-visible:not(.focus-style-block :is(${others.join(", ")}) *) {
--foreground: ${DARK};
--muted-foreground: ${DARK};
background: ${YELLOW};
color: ${DARK};
}
}`,
};
