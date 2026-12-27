import type { ShineSweepOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shineSweepProps: PropDocs<ShineSweepOwnProps> = {
  playOn: {
    type: '"hover" | "view" | "interval"',
    default: '"hover"',
    description:
      "What sets it off. hover: a pointer or the keyboard's focus that comes to the link or button around it, or without one to the element it lies in. view: the first time it is seen. interval: again and again.",
  },
  interval: {
    type: "number",
    default: "5",
    description:
      "Seconds from one pass to the next with interval, from 1. The first one waits as long.",
  },
  duration: {
    type: "number",
    default: "by the width",
    description:
      "Seconds for one pass. By default the element's width decides: half a second for a badge, up to 1.4.",
  },
  angle: {
    type: "number",
    default: "20",
    description: "How far the band leans, in degrees from upright, from -60 to 60.",
  },
  width: {
    type: "number",
    default: "0.3",
    description: "How wide the band is, as a share of the element, from 0.05 to 1.",
  },
  color: {
    type: "string",
    default: "white, with an edge of cobalt and one of sun",
    description: "One colour for the band.",
  },
  intensity: {
    type: "number",
    default: "0.35",
    description: "How strong the light is, from 0 to 0.6.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Starts no pass until it is false again.",
  },
};

export default {
  kind: "effect",
  id: "shine-sweep",
  title: "Shine Sweep",
  description: "One band of light that passes over a button, a badge, a card or a picture.",
  category: "interactive-effects",
  keywords: ["shine", "glare", "shiny button", "gloss", "light sweep", "hover effect", "attention"],
  imports: ["Button", "ShineSweep"],
  usage:
    'export function Book() {\n  return (\n    <Button style={{ position: "relative" }}>\n      Book a table\n      <ShineSweep />\n    </Button>\n  );\n}',
  notes: [
    {
      id: "place",
      title: "Where it goes",
      text: 'Put it last inside the element it lights, which needs `position: relative`. With Tailwind that is `className="relative"`. It takes the element\'s corners and size by itself, cuts the light off at the edge, and lets every press through.',
    },
    {
      id: "one-pass",
      title: "One pass at a time",
      text: "The band starts and ends outside the element. When the pointer leaves on the way, it goes on to the end, and one that comes back meanwhile starts no second. A finger sets off nothing, and neither does a disabled button.",
    },
    {
      id: "surface",
      title: "On light and dark",
      text: "On a filled button or a picture people see the white middle. On a white card they see its two edges, a cool one and a warm one. For a surface of your own colours, set `color` and `intensity`.",
    },
    {
      id: "sparingly",
      title: "How often",
      text: '`playOn="interval"` asks for attention again and again, so keep it to one element of a page, and give people a button that pauses it, such as Pause Motion Button.',
    },
  ],
  examples: ["shine-sweep-buttons", "shine-sweep-picture", "shine-sweep-badge"],
  picture: { hover: "Book a table", after: 250 },
  exampleTitles: {
    "shine-sweep-buttons": "Buttons that answer the pointer",
    "shine-sweep-picture": "A picture that is a link",
    "shine-sweep-badge": "Every five seconds, with a pause button",
  },
  props: [{ component: "ShineSweep", rows: shineSweepProps, inherits: renderNote("span") }],
  panel: {
    controls: {
      ShineSweep: {
        interval: { range: [1, 10, 1] },
        duration: { range: [0.2, 3, 0.1] },
        angle: { range: [-60, 60, 5] },
        width: { range: [0.05, 1, 0.05] },
        intensity: { range: [0, 0.6, 0.05] },
      },
    },
  },
  // playOn and angle have no axis: at rest they all look the same.
  variants: { axes: { width: [0.15, 0.3, 0.6] } },
  accessibility:
    "Decorative: hidden from assistive tech, without a Tab stop, and presses pass through it. Focus from the keyboard sets it off like a pointer, and never replaces the focus ring. While the band is over small words they have less contrast for a moment, so keep the intensity low there. In forced colours and on paper it is gone.",
  motion:
    "One transform moves the band, so nothing is laid out again. With reduced motion there is no band at all. With interval it rests while it is off-screen or the tab is hidden, and paused stops it.",
} as const satisfies Item;
