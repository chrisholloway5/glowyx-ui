import type { GradientTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const gradientTextProps: PropDocs<GradientTextOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Colours of the gradient, in order; it loops back to the first. Check each keeps 4.5:1 on your background.",
  },
  duration: {
    type: "number",
    default: "6",
    description:
      "Seconds for one pass of the gradient. A bigger number is slower. Another number while it moves puts the gradient in another place. To stop it, use paused.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description:
      "Holds the gradient where it is; it goes on from there. Set it from the start for a still gradient.",
  },
};

export default {
  kind: "effect",
  id: "gradient-text",
  title: "Gradient Text",
  description: "Text painted with a slowly moving gradient. The words stay real, selectable text.",
  category: "text-effects",
  keywords: ["text gradient", "gradient heading", "colourful text", "headline"],
  imports: ["GradientText"],
  usage:
    "export function Headline() {\n  return (\n    <h1>\n      Build something <GradientText>brilliant</GradientText>\n    </h1>\n  );\n}",
  notes: [
    {
      id: "emoji",
      title: "Emoji",
      text: "Emoji inside Gradient Text turn into flat shapes in the gradient's colours. Put them next to it instead.",
    },
    {
      id: "whole-headings",
      title: "Whole headings",
      text: "Put Gradient Text inside the heading, as above. If you make it the heading with `render`, give it some padding at the bottom: with a tight line height the tails of g and y are cut off.",
    },
  ],
  examples: ["gradient-text-basic", "gradient-text-custom"],
  exampleTitles: { "gradient-text-custom": "Custom colours" },
  props: [{ component: "GradientText", rows: gradientTextProps, inherits: renderNote("span") }],
  // Its props take any colours and pace, so there are no looks to list.
  variants: null,
  accessibility:
    "Screen readers read the words as usual, and people can select and copy them. The default colours keep 4.5:1 contrast in light and dark mode.",
  motion: `Only the background position moves, which is cheap to paint. ${pausesNote}`,
  variables: [
    {
      name: "--glowyx-gradient-text-duration",
      type: "time",
      default: "6s",
      description: "How long the colours take to pass once; the duration prop comes before it.",
      part: ">span",
    },
  ],
} as const satisfies Item;
