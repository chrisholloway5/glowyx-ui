import type { BorderBeamOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const borderBeamProps: PropDocs<BorderBeamOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description: "Colours from the head of the light to the end of its tail, any number.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less holds the light where it is. At 1 it goes 140 pixels a second, the same on every side.",
  },
  length: {
    type: "number",
    default: "140",
    description:
      "Length of the light along the border, in pixels, from 20 to 620. It never takes more than 40% of the way round.",
  },
  width: {
    type: "number",
    default: "2",
    description: "Thickness of the lit line, in pixels, from 1 to 20.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the light where it is; it goes on from there.",
  },
};

export default {
  kind: "effect",
  id: "border-beam",
  title: "Border Beam",
  description: "A light that travels around the edge of a card or button.",
  category: "interactive-effects",
  keywords: [
    "animated border",
    "glowing border",
    "moving border",
    "border light",
    "highlight card",
    "outline",
  ],
  imports: ["BorderBeam", "Card", "CardHeader", "CardTitle"],
  usage:
    'export function Plan() {\n  return (\n    <Card style={{ position: "relative" }}>\n      <CardHeader>\n        <CardTitle>Team plan</CardTitle>\n      </CardHeader>\n      <BorderBeam />\n    </Card>\n  );\n}',
  notes: [
    {
      id: "place",
      title: "Where it goes",
      text: 'Put it last inside the element it outlines, which needs `position: relative`. The code above sets that in `style`, which works in any project. With Tailwind, `className="relative"` does the same. The light takes the element\'s corners by itself. If the element hides its overflow, the light runs just inside the border. If it scrolls, the light would scroll away with the content: put it in an element around the one that scrolls.',
    },
    {
      id: "one",
      title: "One at a time",
      text: "Light one card of a group, not all of them. Cards of the same size would run in step, and none would stand out. On a button in the theme's primary colour the light's head hardly shows: give it lighter `colors`.",
    },
  ],
  examples: ["border-beam-recommended-plan", "border-beam-button"],
  props: [{ component: "BorderBeam", rows: borderBeamProps, inherits: renderNote("span") }],
  // A thin or a bold line, a short or a long light. Colours and pace are anybody's own.
  variants: { axes: { width: [1, 2, 4], length: [64, 140, 280] } },
  size: {
    limit: 2750,
    why: "It traces the path round the element itself, with four different corners and borders, because the CSS shapes that could do it are too new for our oldest browsers.",
  },
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. If the light means something, such as a recommended plan, say it in text too. The default colours keep their contrast in light and dark mode. Check your own.",
  motion: `Its lights move with transform only, around a path measured from your element, so the pace is even on every side and corner. While the element changes size, the path is measured again in every frame, which costs more than the light itself. When it is still from the start, the light rests on the top-left corner. ${pausesNote}`,
} as const satisfies Item;
