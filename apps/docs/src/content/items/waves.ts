import type { WavesOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const wavesProps: PropDocs<WavesOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Three colours, from the crest down. With fewer, the last one repeats; more are ignored.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less holds the swells where they are. At 1 the near swell repeats every 20 seconds. Another speed above 0 puts them in another place.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the swells where they are; they go on from there.",
  },
};

export default {
  kind: "effect",
  id: "waves",
  title: "Waves",
  description: "Slow swells of light along the bottom of a section.",
  category: "background-effects",
  keywords: ["background", "animated waves", "wave divider", "sea", "swell", "hero", "footer"],
  imports: ["Waves"],
  usage:
    'export function Hero() {\n  return (\n    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>\n      <Waves />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent it fills",
      text: 'Waves fills its parent and sits behind the rest of its content. For that the parent needs `position: relative`, `isolation: isolate` and `overflow: hidden`. The code above sets them in `style`, which works in any project. With Tailwind, `className="relative isolate overflow-hidden"` does the same.',
    },
    {
      id: "place",
      title: "Lower, or from the top",
      text: '`-bottom-16` sinks the swells, `rotate-180` hangs them from the top. Without Tailwind, set it in `style`: `{ bottom: -64 }` or `{ rotate: "180deg" }`.',
    },
  ],
  examples: ["waves-hero", "waves-from-the-top"],
  props: [{ component: "Waves", rows: wavesProps, inherits: renderNote("div") }],
  // Its props take any colours and any pace, so there are no looks to list.
  variants: null,
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. With the default colours, text in `foreground` and `muted-foreground` keeps 4.5:1 contrast on the page background in light and dark mode. Links in the primary colour fall to 4.2:1 on the swells: keep them off the light. Check your own colours. Give people a button that sets `paused`.",
  motion: `Three layers slide sideways using transform only, and their blur is painted once. ${pausesNote}`,
} as const satisfies Item;
