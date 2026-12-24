/** preset-shadow.css: six kinds of depth, from a flat sheet to cut card. */
import {
  inside,
  insideThatSets,
  lines,
  type ShapeSheet,
  usage,
  type Values,
  variablesOf,
} from "./shape-sheet.ts";

/** So much of the shadow's colour, and twice as much at night, where a shadow is hardly seen. */
const dark = (percent: number) =>
  `color-mix(in oklab, var(--shadow-color, #000) calc(${percent}% * (1 + var(--glow-dark, 0))), transparent)`;
/** A line of the text's colour, mixed where it is drawn. */
const line = (width: number, percent: number) =>
  `0 0 0 ${width}px color-mix(in oklab, currentColor ${percent}%, transparent)`;
const INK = "var(--foreground)";
/** A shadow like a shape, and the line around the thing where it has no border. */
const cut = (way: number, edge = 0) =>
  `${edge ? `0 0 0 ${edge}px ${INK}, ` : ""}${way}px ${way}px 0 ${edge}px ${INK}`;

const NONE = "0 0 #0000";

/** The shadows of all that has one, in proportion: a card that is flat beside a dialog that isn't looks wrong. */
const roles = (shadows: Record<"control" | "card" | "popup" | "dialog" | "drag", string>): Values =>
  Object.fromEntries(
    Object.entries(shadows).map(([role, value]) => [`glowyx-shadow-${role}`, value]),
  );

const depths: Readonly<Record<string, Values>> = {
  "depth-flat": {
    ...roles({
      control: NONE,
      card: NONE,
      popup: line(1, 30),
      dialog: line(1, 30),
      drag: line(2, 50),
    }),
    "glowyx-card-line": "0px",
    "glowyx-depth-step": "5%",
  },
  "depth-line": {
    ...roles({
      control: NONE,
      card: NONE,
      popup: line(1, 60),
      dialog: line(1, 60),
      drag: line(2, 80),
    }),
    "glowyx-depth-ink": "45%",
  },
  "depth-quiet": {},
  "depth-soft": {
    ...roles({
      control: `0 1px 3px ${dark(5)}, 0 4px 12px -2px ${dark(6)}`,
      card: `0 2px 6px ${dark(3)}, 0 12px 32px -8px ${dark(10)}`,
      popup: `0 4px 12px ${dark(6)}, 0 24px 56px -12px ${dark(18)}`,
      dialog: `0 8px 24px ${dark(8)}, 0 40px 80px -16px ${dark(24)}`,
      drag: `0 12px 32px ${dark(10)}, 0 56px 112px -20px ${dark(32)}`,
    }),
    "glowyx-depth-lift": "2%",
  },
  "depth-deep": {
    ...roles({
      control: `0 1px 1px ${dark(12)}, 0 2px 4px ${dark(18)}`,
      card: `0 4px 8px -2px ${dark(16)}, 0 16px 32px -8px ${dark(22)}`,
      popup: `0 8px 16px -4px ${dark(24)}, 0 32px 64px -12px ${dark(40)}`,
      dialog: `0 12px 24px -6px ${dark(28)}, 0 48px 96px -16px ${dark(50)}`,
      drag: `0 16px 32px -8px ${dark(32)}, 0 64px 128px -20px ${dark(60)}`,
    }),
  },
  "depth-hard": {
    ...roles({
      control: cut(2),
      card: cut(4),
      popup: cut(4, 2),
      dialog: cut(6, 2),
      drag: cut(10, 2),
    }),
    "glowyx-line": "2px",
    "glowyx-depth-ink": "100%",
    "glowyx-depth-press": "2px",
    "glowyx-depth-pressed": NONE,
    "glowyx-depth-room": "4px",
  },
};

const names = variablesOf({ classes: depths });
const but = (without: string) => Object.keys(depths).filter((name) => name !== without);
const others = but("depth-hard")
  .map((name) => `.${name}`)
  .join(", ");
const changed = inside(...but("depth-quiet"));
const hard = inside("depth-hard");

/** Tailwind's own shadows, for a part that says nothing: exactly what its class gives. */
const own = (layers: readonly string[], opacity: number) =>
  layers.map((layer) => `${layer} var(--tw-shadow-color, rgb(0 0 0 / ${opacity}))`).join(", ");
const steps = {
  xs: own(["0 1px 2px 0"], 0.05),
  sm: own(["0 1px 3px 0", "0 1px 2px -1px"], 0.1),
  md: own(["0 4px 6px -1px", "0 2px 4px -2px"], 0.1),
  lg: own(["0 10px 15px -3px", "0 4px 6px -4px"], 0.1),
};
/** What a class changes in some state, such as under the pointer, is left to it. */
const unless = (kind: string) => `:not([class*=":${kind}-"])`;
const free = unless("shadow");
/** A line with a colour of its own on one side, as `border-l-primary` gives it, stays as it is. */
const plain = `:not(${['[class*=":border-"]', ...[..."lrsetbxy"].map((side) => `[class*="border-${side}-"]`)].join(", ")})`;

export const shadow: ShapeSheet = {
  id: "preset-shadow",
  about: `Six kinds of depth for the page or for a part of it: \`depth-flat\`, \`depth-line\`, \`depth-quiet\`, which is
the default and takes a part back to it, \`depth-soft\`, \`depth-deep\` and \`depth-hard\`. Each says how
buttons, fields, cards, popups, dialogs and what is dragged stand out from the page.

${usage("preset-shadow", "shape-shadow.ts")}`,
  classes: depths,
  endsAtThemes: true,
  layered: `/* The hard ones are drawn in the colour of the text, which is another one in a dark part. */
:where(.depth-hard :is(.dark, .light):not(.depth-hard :is(${others}) *)) {
${lines(depths["depth-hard"] ?? {})}
}

/* A wireframe is flat, whatever is around it or in it. */
.wireframe.wireframe.wireframe${changed},
.wireframe.wireframe.wireframe :is(${but("")
    .map((name) => `.${name}`)
    .join(", ")}) {
${names.map((name) => `--${name}: initial;`).join("\n")}
}`,
  // In no layer and after styles.css, so that they win over the component's own classes. What has no
  // value gives those back, so a part can take the default again.
  rules: `${Object.entries(steps)
    .map(
      ([step, value]) =>
        `[class~="shadow-${step}"]${free}${changed} {\n--tw-shadow: var(--glowyx-shadow-${{ xs: "control", sm: "card", md: "popup", lg: "popup" }[step]}, ${value});\n}`,
    )
    .join("\n\n")}

/* A card has the smallest step in a colour of its own. */
[class~="shadow-xs"][class~="bg-card"]${free}${changed} {
--tw-shadow: var(--glowyx-shadow-card, ${steps.xs});
}

[class~="bg-card"]${unless("bg")}${insideThatSets(depths, "glowyx-depth-step", "glowyx-depth-lift")} {
background-color: color-mix(in oklab, var(--card), var(--foreground) calc(var(--glowyx-depth-step, 0%) + var(--glowyx-depth-lift, 0%) * var(--glow-dark, 0)));
}

[class~="border-border"]${plain}${insideThatSets(depths, "glowyx-depth-ink")} {
border-color: color-mix(in oklab, var(--border), var(--foreground) var(--glowyx-depth-ink, 0%));
}

/* A button goes down into its shadow. */
[data-slot="button"][class~="shadow-xs"]:active:not(:disabled, [data-disabled], [class*="active:translate-"])${hard} {
--tw-shadow: var(--glowyx-depth-pressed, var(--glowyx-shadow-control, ${steps.xs}));
translate: var(--glowyx-depth-press, 0) var(--glowyx-depth-press, 0);
}

/*
 * Room for a shadow like a shape, so that a box that scrolls doesn't cut it. Under every class for a margin
 * or a gap, which stand in Tailwind's next layer. Without Tailwind, styles.css has the same rule.
 */
@layer components {
[class~="bg-card"][class~="shadow-xs"]${hard} {
margin-inline-end: var(--glowyx-depth-room, 0);
margin-block-end: var(--glowyx-depth-room, 0);
}
}`,
};
