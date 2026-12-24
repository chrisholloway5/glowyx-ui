import type { MagneticOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const magneticProps: PropDocs<MagneticOwnProps> = {
  distance: {
    type: "number",
    default: "8",
    description: "The furthest it moves, in pixels, from 0 to 64.",
  },
  reach: {
    type: "number",
    default: "32",
    description: "How far outside its edge the pull begins, in pixels, from 0 to 400.",
  },
  color: {
    type: "string",
    default: "the theme's coral glow",
    description: 'Colour of the light behind it. "transparent" turns it off.',
  },
};

export default {
  kind: "effect",
  id: "magnetic",
  title: "Magnetic",
  description: "Makes a button lean towards the pointer, with a little light on that side.",
  category: "interactive-effects",
  keywords: ["magnetic button", "hover effect", "cursor", "pointer", "attract", "cta"],
  imports: ["Button", "Magnetic"],
  usage:
    "export function StartButton() {\n  return (\n    <Magnetic>\n      <Button>Start for free</Button>\n    </Magnetic>\n  );\n}",
  notes: [
    {
      id: "neighbours",
      title: "Neighbours",
      text: "Only the one nearest the pointer leans. Leave a gap wider than `distance` between two, so that the one that leans can't touch the next.",
    },
    {
      id: "full-width",
      title: "Full width",
      text: "Put `w-full` on both Magnetic and the Button. Without Tailwind, set the width in `style` on both.",
    },
    {
      id: "where-to-use-it",
      title: "Where to use it",
      text: "Wrap one or two things that matter, not every row of a table, and not running text: its contents don't wrap across lines. Don't put one inside another.",
    },
    {
      id: "without-a-fill",
      title: "Links and ghost buttons",
      text: 'The light is behind what you wrap, so it shines through anything without a background of its own and can make its words hard to read. Give that a background, or turn the light off with `color="transparent"`.',
    },
  ],
  examples: ["magnetic-call-to-action", "magnetic-icon-button"],
  props: [{ component: "Magnetic", rows: magneticProps, inherits: renderNote("span") }],
  // Its props take any distance and colour, so there are no looks to list.
  variants: null,
  accessibility:
    "Magnetic adds nothing for screen readers or the keyboard: the button inside keeps its name, its focus ring and its place in the Tab order. It never moves out from under the pointer, and it ignores touch. Around a disabled or loading button it stays still and dark.",
  motion:
    "Only transforms and opacity change, and only while the pointer is near. With reduced motion it stays still and lights up on hover.",
} as const satisfies Item;
