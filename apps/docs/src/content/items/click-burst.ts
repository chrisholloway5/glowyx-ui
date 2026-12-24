import type { ClickBurstOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const clickBurstProps: PropDocs<ClickBurstOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Colours of the light, any number. The first flies furthest, the last stays nearest.",
  },
  count: {
    type: "number",
    default: "18",
    description: "Beads of light in a burst, from 0 to 60.",
  },
  distance: {
    type: "number",
    default: "56",
    description: "How far the furthest bead flies, in pixels, from 0 to 75.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Set false for clicks that shouldn't burst, such as an unlike.",
  },
};

export default {
  kind: "effect",
  id: "click-burst",
  title: "Click Burst",
  description: "A small burst of light from the point you click.",
  category: "interactive-effects",
  keywords: ["like button", "sparkle", "spark", "particles", "celebrate", "confetti", "favourite"],
  imports: ["Button", "ClickBurst"],
  usage:
    'export function SaveButton() {\n  return (\n    <ClickBurst>\n      <Button variant="outline">Save changes</Button>\n    </ClickBurst>\n  );\n}',
  notes: [
    {
      id: "full-width",
      title: "A button as wide as its parent",
      text: 'Click Burst is only as wide as what is in it. To let a button fill its parent, pass `className="flex"` to Click Burst, or `style={{ display: "flex" }}` without Tailwind, and make the button wide as you always do.',
    },
  ],
  examples: ["click-burst-like", "click-burst-save-button"],
  props: [{ component: "ClickBurst", rows: clickBurstProps, inherits: renderNote("span") }],
  // Its props take any colour, number and distance, and at rest it looks like nothing at all.
  picture: { press: "Like", after: 220 },
  variants: null,
  accessibility:
    "The burst is hidden from assistive tech and never gets in the way of the click. Enter and Space set it off too. Don't let it be the only sign that something worked: change the label or show a message.",
  motion:
    "Each burst lasts 0.7 seconds, moves with transform and opacity, and removes itself. When the visitor has asked their system for reduced motion, there is no burst.",
} as const satisfies Item;
