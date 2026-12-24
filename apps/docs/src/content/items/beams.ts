import type { BeamsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const beamsProps: PropDocs<BeamsOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Three colours, from each beam's crisp edge to its soft side. With fewer, the last one repeats; more are ignored.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less holds the beams where they are. At 1 the first beam swings out and back in 20 seconds. Another speed while they move puts them in another place.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the beams where they are; they go on from there.",
  },
};

export default {
  kind: "effect",
  id: "beams",
  title: "Beams",
  description: "Three beams of light that hang above a section and swing slowly across it.",
  category: "background-effects",
  keywords: ["background", "light rays", "light beams", "stage lights", "god rays", "hero"],
  imports: ["Beams"],
  usage:
    'export function Hero() {\n  return (\n    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>\n      <Beams />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent it fills",
      text: 'Beams fills its parent and sits behind the rest of its content. For that the parent needs `position: relative`, `isolation: isolate` and `overflow: hidden`. The code above sets them in `style`, which works in any project. With Tailwind, `className="relative isolate overflow-hidden"` does the same.',
    },
    {
      id: "from-the-right",
      title: "From the right",
      text: '`-scale-x-100` makes the light come from the right. Without Tailwind, set it in `style`: `{ scale: "-1 1" }`.',
    },
  ],
  examples: ["beams-hero", "beams-from-the-right"],
  props: [{ component: "Beams", rows: beamsProps, inherits: renderNote("div") }],
  // Its props take any colours and any pace, so there are no looks to list.
  variants: null,
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. With the default colours, text keeps 4.5:1 contrast on the page background in light and dark mode, muted text included. Check your own colours, and don't put a second background effect in the same section: their light adds up. Give people a button that sets `paused`.",
  motion: `Three beams swing using transform only. Their layers grow with the section, so in one taller than about 1500px give Beams a height of its own: \`style={{ bottom: "auto", height: 900 }}\`. ${pausesNote}`,
} as const satisfies Item;
