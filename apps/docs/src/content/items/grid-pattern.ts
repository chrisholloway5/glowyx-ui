import type { GridPatternOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const gridPatternProps: PropDocs<GridPatternOwnProps> = {
  variant: {
    type: '"dots" | "lines"',
    default: '"dots"',
    description:
      "What the sheet is made of. Keep lines behind cards and large type, never behind a paragraph.",
  },
  gap: {
    type: "number",
    default: "24, or 40 for lines",
    description: "Pixels from one dot or line to the next, from 8 to 400.",
  },
  quiet: {
    type: "boolean",
    default: "true",
    description:
      "Fades the pattern to 30% behind text in the middle of the section. Set it to false behind cards and headings alone.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Three colours, from the light's crisp edge to its tail. With fewer, the last one repeats; more are ignored.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less holds the light where it is. At 1 a light crosses in 27 seconds. Another speed while it moves puts it in another place.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the light where it is; it goes on from there.",
  },
};

export default {
  kind: "effect",
  id: "grid-pattern",
  title: "Grid Pattern",
  description: "A sheet of dots or lines, lit from behind by a passing light.",
  category: "background-effects",
  keywords: [
    "background",
    "dot pattern",
    "grid background",
    "dotted background",
    "grid lines",
    "graph paper",
    "hero",
  ],
  imports: ["GridPattern"],
  usage:
    'export function Hero() {\n  return (\n    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>\n      <GridPattern />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent it fills",
      text: 'Grid Pattern fills its parent and sits behind the rest of its content. For that the parent needs `position: relative`, `isolation: isolate` and `overflow: hidden`. The code above sets them in `style`, which works in any project. With Tailwind, `className="relative isolate overflow-hidden"` does the same.',
    },
  ],
  examples: ["grid-pattern-dots", "grid-pattern-lines"],
  props: [{ component: "GridPattern", rows: gridPatternProps, inherits: renderNote("div") }],
  // Dots or lines, close together or far apart. Colours and pace are anybody's own.
  variants: { axes: { variant: ["dots", "lines"], gap: [24, 40, 64] } },
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. The pattern fades behind text in the middle of the section, so a hero stays readable. Put body text that sits anywhere else on a card, or add `opacity-30`. Without Tailwind, set it in `style`: `{ opacity: 0.3 }`. Use lines behind cards and large type only. That holds for the default colours on the page background: check your own, and don't put a second background effect in the same section. Give people a button that sets `paused`.",
  motion: `The pattern stands still and two lights slide behind it, using transform only. ${pausesNote}`,
  variables: [
    {
      name: "--glowyx-grid-pattern-dot-size",
      default: "2px",
      description: "How large a dot is. Where the light is, it is larger.",
      part: ">div",
    },
    {
      name: "--glowyx-grid-pattern-line",
      default: "1px",
      description: "How thick a line is.",
      part: ">div",
    },
    {
      name: "--glowyx-grid-pattern-strength",
      type: "number",
      default: "0.22",
      description: "How much of the pattern one sees where the light isn't, from 0 to 1.",
      part: ">div",
    },
  ],
} as const satisfies Item;
