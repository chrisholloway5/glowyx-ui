import type { ParticlesOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const particlesProps: PropDocs<ParticlesOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Three colours a speck glows, from just lit to nearly cold. The first is also the light's. With fewer, the last one repeats; more are ignored.",
  },
  density: {
    type: "number",
    default: "1",
    description:
      "How many specks: 0.5 is half as many. The number follows the size of the box and stops at 500, which a box of 1440 × 800 pixels reaches at 1. 0 or less counts as 1.",
  },
  quiet: {
    type: "boolean",
    default: "true",
    description: "Fades the specks to a quarter behind text in the middle of the section.",
  },
  interactive: {
    type: "boolean",
    default: "false",
    description: "The light follows a mouse or pen over the parent element.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less holds the dust and the light where they are.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the dust and the light where they are; they go on from there.",
  },
};

export default {
  kind: "effect",
  id: "particles",
  title: "Particles",
  description: "Dust in a beam of light: specks glow as the light passes over them, then cool.",
  category: "background-effects",
  keywords: ["background", "particle background", "dust", "stars", "specks", "canvas", "hero"],
  imports: ["Particles"],
  usage:
    'export function Hero() {\n  return (\n    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>\n      <Particles />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent it fills",
      text: 'Particles fills its parent and sits behind the rest of its content. For that the parent needs `position: relative`, `isolation: isolate` and `overflow: hidden`. The code above sets them in `style`, which works in any project. With Tailwind, `className="relative isolate overflow-hidden"` does the same.',
    },
    {
      id: "small-cards",
      title: "In a small card",
      text: "The quiet middle is about 720 pixels wide, so a small card lies inside it as a whole. If no text stands over the dust, set `quiet={false}` to see the specks at full strength.",
    },
  ],
  examples: ["particles-hero", "particles-follow-the-pointer"],
  props: [{ component: "Particles", rows: particlesProps, inherits: renderNote("div") }],
  // Its props take any colours, number of specks and pace, so there are no looks to list.
  variants: null,
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. The specks fade behind text in the middle of the section, so a hero stays readable. Put body text that sits anywhere else on a card, or add `opacity-30`. Without Tailwind, set it in `style`: `{ opacity: 0.3 }`. The default colours keep their contrast in light and dark mode. Check your own, and don't put a second background effect in the same section: their light adds up. Give people a button that sets `paused`.",
  motion: `It draws on a canvas about 30 times a second, which costs more than our other backgrounds, and less with a lower \`density\`. ${pausesNote}`,
} as const satisfies Item;
