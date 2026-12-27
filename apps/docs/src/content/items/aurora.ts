import type { AuroraOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const auroraProps: PropDocs<AuroraOwnProps> = {
  colors: {
    type: "readonly [string, string, string]",
    default: "the theme's glows",
    description: "One colour per layer of light.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Drift speed: 2 is twice as fast, and 0 or less holds the light where it is. At 1 a cycle takes 20 seconds. Another speed while the light moves puts it in another place.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the light where it is; it goes on from there.",
  },
  blur: {
    type: "number",
    default: "80",
    description: "Softness of the light, in pixels. Lower it if scrolling feels heavy.",
  },
};

export default {
  kind: "effect",
  id: "aurora",
  title: "Aurora",
  description: "Soft, drifting light behind your content.",
  category: "background-effects",
  keywords: ["background", "gradient background", "northern lights", "blobs", "glow", "hero"],
  imports: ["Aurora"],
  usage:
    'export function Hero() {\n  return (\n    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>\n      <Aurora />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent it fills",
      text: 'Aurora fills its parent and sits behind the rest of its content. For that the parent needs `position: relative`, `isolation: isolate` and `overflow: hidden`. The code above sets them in `style`, which works in any project. With Tailwind, `className="relative isolate overflow-hidden"` does the same.',
    },
  ],
  examples: ["aurora-hero"],
  props: [{ component: "Aurora", rows: auroraProps, inherits: renderNote("div") }],
  // Its props take any colour, pace and softness, so there are no looks to list.
  variants: null,
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. Check your text's contrast over the brightest part of the light.",
  motion: `Three blurred layers drift using transform only; the blur is the costly part. ${pausesNote}`,
  variables: [
    {
      name: "--glowyx-aurora-strength",
      type: "number",
      default: "0.35",
      description: "How strong the light is, from 0 to 1.",
      part: ">div",
    },
    {
      name: "--glowyx-aurora-blur",
      default: "80px",
      description: "How soft the light is; the blur prop comes before it.",
      part: ">div",
    },
  ],
} as const satisfies Item;
