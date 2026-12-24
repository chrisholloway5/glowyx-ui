import type { GlowBorderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pausesNote } from "../shared/effects.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const glowBorderProps: PropDocs<GlowBorderOwnProps> = {
  motion: {
    type: '"still" | "breathe" | "turn" | "pointer"',
    default: '"still"',
    description:
      "What the light does: rests, grows and fades slowly, goes round, or shines towards a pointer that comes within 80 pixels.",
  },
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description: "Colours along the line, any number. One alone works too.",
  },
  width: {
    type: "number",
    default: "1.5",
    description: "Thickness of the line, in pixels, from 1 to 8.",
  },
  halo: {
    type: "number",
    default: "0.35",
    description:
      "How strong the light is that spills outside, from 0 to 1. In dark mode it counts double.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier for breathe and turn: 2 is twice as fast, and 0 or less holds the light. At 1 a breath takes 4 seconds and a turn 9.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds breathe and turn where they are; they go on from there.",
  },
  showOn: {
    type: '"always" | "hover" | "focus"',
    default: '"always"',
    description:
      "When it is lit: always, while the element is pointed at or has the keyboard's focus, or only with that focus. The focus may be on the element or on something in it.",
  },
  active: {
    type: "boolean",
    description: "Lights it or puts it out by hand, whatever showOn says.",
  },
};

export default {
  kind: "effect",
  id: "glow-border",
  title: "Glow Border",
  description: "A line of coloured light round any element: still, breathing or turning.",
  category: "interactive-effects",
  keywords: [
    "gradient border",
    "glowing border",
    "neon border",
    "focus glow",
    "animated outline",
    "highlight card",
  ],
  imports: ["Card", "CardHeader", "CardTitle", "GlowBorder"],
  usage:
    'export function Plan() {\n  return (\n    <Card style={{ position: "relative" }}>\n      <CardHeader>\n        <CardTitle>Studio plan</CardTitle>\n      </CardHeader>\n      <GlowBorder />\n    </Card>\n  );\n}',
  notes: [
    {
      id: "place",
      title: "Where it goes",
      text: 'Put it last inside the element it frames, which needs `position: relative`. With Tailwind that is `className="relative"`. It takes the element\'s corners by itself, and changes neither its size nor its background, so it works on glass and on pictures. If the element hides its overflow, the line stays and the light outside is cut off. If it scrolls, put the line in an element around it.',
    },
    {
      id: "field",
      title: "Round a field",
      text: "An `input` can't hold anything, so put both in an element with the field's corners. `showOn=\"focus\"` then lights the line while the field has the focus. It comes in addition to the focus ring: leave that one on.",
      code: '<div className="relative rounded-md">\n  <Input aria-label="City" />\n  <GlowBorder showOn="focus" />\n</div>',
    },
    {
      id: "beam",
      title: "Glow Border or Border Beam",
      text: "Glow Border lights the whole line. Border Beam is one light that travels along it. Use one of them on one element of a page, or neither stands out.",
    },
  ],
  examples: [
    "glow-border-featured-card",
    "glow-border-search",
    "glow-border-busy-panel",
    "glow-border-buttons",
  ],
  props: [{ component: "GlowBorder", rows: glowBorderProps, inherits: renderNote("span") }],
  // showOn has no axis: at rest hover and focus show nothing, so they are in the examples.
  variants: {
    axes: {
      motion: ["still", "breathe", "turn", "pointer"],
      width: [1, 1.5, 4],
      halo: [0, 0.35, 0.8],
    },
    except: [
      {
        when: { width: [1, 4], halo: [0, 0.8] },
        why: "The light outside is the same round a thin and a thick line.",
      },
    ],
  },
  accessibility:
    "Decorative: hidden from assistive tech, and clicks pass through it. If the light means something, such as work that goes on, say it in text too. It never replaces a focus ring. In forced colours and on paper it is gone, and the element's own border remains.",
  motion: `Still by default. Turning moves by transform and breathing by opacity, so nothing is laid out again. With reduced motion every kind stands still at its full strength. ${pausesNote}`,
} as const satisfies Item;
