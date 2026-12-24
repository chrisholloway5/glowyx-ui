/** preset-motion.css: five temperaments, from no movement at all to springy. */
import { loadGroups } from "../tokens.ts";
import { inside, type ShapeSheet, usage } from "./shape-sheet.ts";

const spring = loadGroups()
  .flatMap(({ tokens }) => tokens)
  .find(({ name }) => name === "glowyx-ease-spring-firm")?.derives;
if (!spring) throw new Error("motion.json has no glowyx-ease-spring-firm");

/** Tailwind's classes for a transition, on an element and on what is drawn before and after it. */
const kinds = ["transition-[", "transition-colors", "transition-opacity", "transition-transform"];
const more = ["transition-shadow", "transition-all"];
const moving = `:is(${[...kinds, ...more].map((kind) => `[class*="${kind}"]`).join(", ")}, [class~="transition"])`;
/** As much weight as a component's class for one of its states, such as `data-open:duration-200`. */
const strong = "[class][class]";

const DURATION = "var(--tw-duration, var(--default-transition-duration, 150ms))";
const EASE =
  "var(--tw-ease, var(--default-transition-timing-function, cubic-bezier(0.4, 0, 0.2, 1)))";
const time = (factor: string) => `calc(${DURATION} * ${factor})`;
const FACTOR = "var(--glowyx-motion, 1)";
/** All five: beside the default an app may give a factor of its own. */
const timed = inside(
  ...["none", "calm", "normal", "quick", "springy"].map((name) => `motion-${name}`),
);
const springy = inside("motion-springy");

/** What swings in the springy style. A menu, a list and a tooltip come too often for it. */
const swinging = `:is(${[
  "dialog-content",
  "alert-dialog-content",
  "popover-content",
  "toast",
  "switch-thumb",
]
  .map((slot) => `[data-slot="${slot}"]`)
  .join(", ")})`;

/** Loops that tell of work: they go on, as a slow fade. A skeleton's is one already. */
const work = [
  "animate-spin",
  "indeterminate",
  "loading",
  "load-state",
  "circular-progress",
  "panel-bar",
];
/** These follow the scrolling and not a clock. */
const scrolled = "page-dots";

const others = ["calm", "normal", "quick", "springy"].map((name) => `.motion-${name}`).join(", ");
const within = (name: string, rest: string) =>
  `:not(.motion-${name} :is(${rest}), .motion-${name} :is(${rest}) *)`;
const none = ":is(.motion-none, .motion-none *)";
const still = within("none", others);
const calm = within(
  "calm",
  ["none", "normal", "quick", "springy"].map((name) => `.motion-${name}`).join(", "),
);
const sliding = `:is(.motion-calm, .motion-calm *):is([data-slot="drawer-content"], [data-slot="bottom-sheet-content"])`;

export const motion: ShapeSheet = {
  id: "preset-motion",
  about: `Five temperaments for the page or for a part of it: \`motion-none\`, \`motion-calm\`, \`motion-normal\`, which
is the default and takes a part back to it, \`motion-quick\` and \`motion-springy\`. Who has asked the system
for less motion gets none, whichever of them is set.

${usage("preset-motion", "shape-motion.ts")}`,
  classes: {
    "motion-none": {
      "glowyx-motion": "0",
      "glowyx-pop-scale": "1",
      "glowyx-travel-md": "0px",
    },
    "motion-calm": {
      "glowyx-motion": "1.3",
      "glowyx-pop-scale": "1",
      "glowyx-travel-md": "0px",
    },
    "motion-normal": {},
    "motion-quick": { "glowyx-motion": "0.6" },
    "motion-springy": {
      "glowyx-press-scale": "0.97",
      "glowyx-motion-swing": "2",
      "glowyx-motion-spring": spring,
    },
  },
  // In no layer and after styles.css, so that they win over the component's own time. What has no value
  // gives that back, so a part can take the default again.
  rules: `@media (prefers-reduced-motion: no-preference) {
${moving}${strong}${timed},
[class*="before:transition"]${strong}${timed}::before,
[class*="after:transition"]${strong}${timed}::after {
transition-duration: ${time(FACTOR)};
}

${swinging}${moving}${strong}${springy} {
transition-duration: ${time(`var(--glowyx-motion-swing, ${FACTOR})`)};
transition-timing-function: var(--glowyx-motion-spring, ${EASE});
}

[data-slot="button"]:active:not(:disabled, [data-disabled], [class*="active:scale-"])${springy} {
scale: var(--glowyx-press-scale, 1);
}

/* What slides in from an edge fades in where it stands. */
${sliding}${calm} {
transition-property: opacity;
}

${sliding}:is([data-starting-style], [data-ending-style])${calm} {
transform: none;
opacity: 0;
}
}

${none}[class*="animate-"]:not([class*="${scrolled}"])${still} {
animation-duration: 0s;
animation-delay: 0s;
}

${none}:is(${work.map((name) => `[class*="${name}"]`).join(", ")})[class*="animate-"]${still} {
animation: glowyx-motion-work 2.4s ease-in-out infinite;
}

${none}[class*="animate-pulse"]${still} {
animation-duration: 2.4s;
}

${none}[class*="[transition"]${still} {
transition-duration: 0s;
transition-delay: 0s;
}

@keyframes glowyx-motion-work {
50% {
opacity: 0.4;
}
}`,
};
