import type { TextureOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const textureProps: PropDocs<TextureOwnProps> = {
  variant: {
    type: '"grain" | "paper" | "linen" | "brushed" | "speckle" | "scanlines"',
    default: '"grain"',
    description:
      "The material: even grain, paper with long fibres, woven linen, metal brushed along its length, a few larger flecks, or level hairlines every 4 px.",
  },
  strength: {
    type: '"subtle" | "medium" | "strong"',
    default: '"subtle"',
    description:
      "How much of it one sees: an opacity of 3, 5 or 8%. One of your own in className or style wins.",
  },
  scale: {
    type: '"fine" | "coarse"',
    default: '"fine"',
    description: "coarse draws it twice as large.",
  },
  over: {
    type: "boolean",
    default: "false",
    description:
      "Lays it over what its parent holds, for a picture that fills it, instead of behind that. Presses still reach what is below.",
  },
};

export default {
  kind: "effect",
  id: "texture",
  title: "Texture",
  description:
    "Fine grain, paper or weave over a surface, so that flat colour feels like a material.",
  category: "background-effects",
  keywords: [
    "noise",
    "grain",
    "film grain",
    "grainy gradient",
    "paper texture",
    "linen",
    "brushed metal",
    "background",
  ],
  imports: ["Texture"],
  usage:
    'export function Note() {\n  return (\n    <div style={{ position: "relative", isolation: "isolate", background: "#e8ddc9" }}>\n      <Texture variant="paper" />\n      <p>Back at two.</p>\n    </div>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent it fills",
      text: "Texture fills its parent and lies between the parent's own background and the rest of its content. For that the parent needs `position: relative` and `isolation: isolate`. The code above sets them in `style`, which works in any project. With Tailwind, `className=\"relative isolate\"` does the same. Corners are the parent's.",
    },
    {
      id: "light-and-dark",
      title: "No colour to choose",
      text: "It is black and white in equal parts, so it suits any colour and both modes. On white people see the dark half of it, and on black the light half.",
    },
    {
      id: "cost",
      title: "What it costs",
      text: "Each material is one or two small pictures inside the page's CSS, under 5 KB together, and nothing has to be worked out in the browser. It stands still, needs no JavaScript and works in a server component. A content security policy has to allow `data:` under `img-src`; without it there is no texture and nothing else changes.",
    },
  ],
  examples: [
    "texture-paper-note",
    "texture-gradient",
    "texture-over-a-picture",
    "texture-brushed-bar",
  ],
  exampleTitles: {
    "texture-paper-note": "A note on paper",
    "texture-gradient": "Grain on a gradient",
    "texture-over-a-picture": "Grain over a picture",
    "texture-brushed-bar": "A bar of brushed metal",
  },
  props: [{ component: "Texture", rows: textureProps, inherits: renderNote("div") }],
  variants: {
    axes: {
      variant: ["grain", "paper", "linen", "brushed", "speckle", "scanlines"],
      strength: ["subtle", "medium", "strong"],
      scale: ["fine", "coarse"],
    },
  },
  accessibility:
    "Decorative: hidden from assistive tech, without a Tab stop, and presses pass through it. On the page's background, muted text keeps a contrast of 4.5:1 on every dot of it, at all three strengths. On a surface of your own leave some room: at strong, text that has 5.8:1 on the plain colour still has 4.5:1 on the texture. Don't lay it over text with over. In forced colours and on paper it is gone.",
  motion: "It never moves.",
} as const satisfies Item;
