import type { TextRingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const textRingProps: PropDocs<TextRingOwnProps> = {
  text: {
    type: "string",
    description:
      "The words on the ring, shown in capitals. Up to about 30 letters go round once at a good size; longer texts get smaller letters.",
  },
  separator: {
    type: "string",
    default: '" · "',
    description: "What stands between two of them.",
  },
  repeat: {
    type: 'number | "auto"',
    default: '"auto"',
    description:
      'How often the text goes round. "auto" fills the ring with letters of a good size, and 1 sets the text once, with open spacing.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The diameter: 96, 128 or 176 px. Any other comes by className, such as size-40, and the letters grow with it.",
  },
  reading: {
    type: '"outside" | "inside"',
    default: '"outside"',
    description:
      "From where the words are read: from outside they stand on the circle, from inside they hang in it.",
  },
  spin: {
    type: '"always" | "hover" | "scroll" | "never"',
    default: '"always"',
    description:
      "What turns the ring: time, the pointer or the keyboard's focus on it, the page as it scrolls, or nothing.",
  },
  duration: {
    type: "number",
    default: "18",
    description:
      "Seconds for a whole turn; a bigger number is slower, and 0 holds it still. By scrolling, 40 px count as a second. Another duration while it turns puts the ring in another place.",
  },
  reverse: {
    type: "boolean",
    default: "false",
    description: "Turns against the clock.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the ring where it is. It goes on from there.",
  },
  variant: {
    type: '"plain" | "card"',
    default: '"plain"',
    description: "Whether a round card lies behind it, as it needs one over a picture.",
  },
};

export default {
  kind: "effect",
  id: "text-ring",
  title: "Text Ring",
  description: "A round seal of slowly turning text, with an icon or a button in its middle.",
  category: "text-effects",
  keywords: [
    "circular text",
    "spinning badge",
    "round text",
    "rotating text",
    "seal",
    "stamp",
    "text on a circle",
  ],
  imports: ["TextRing"],
  usageImports: [{ from: "lucide-react", names: ["ArrowDown"] }],
  usage:
    'export function ScrollDown() {\n  return (\n    <TextRing text="Scroll down" spin="scroll" render={<a href="#work" />}>\n      <ArrowDown aria-hidden="true" />\n    </TextRing>\n  );\n}',
  notes: [
    {
      id: "middle",
      title: "The middle",
      text: "What stands inside doesn't turn. An icon takes the right size by itself, a picture fills the inner circle, and a button can be pressed. Without children there is only the ring.",
    },
    {
      id: "over-a-picture",
      title: "Over a picture",
      text: 'Place it with `className="absolute end-4 top-4"` in a parent with `position: relative`. Clicks go through it to what lies below. That isn\'t so for a link, for what stands in the middle, and with `spin="hover"`, when the ring has to feel the pointer.',
    },
    {
      id: "letters",
      title: "The letters",
      text: 'They take the font and the colour of the element: `className="font-serif text-primary normal-case"`. The text is stretched so that it closes without a seam. In a very narrow or very wide font, set `repeat` yourself if the letters stand too far apart or too close.',
    },
    {
      id: "scripts",
      title: "Arabic, Hebrew, Hindi",
      text: "Words whose letters hang together stay whole. Each stands straight at its place on the circle, and in Arabic and Hebrew they go round from right to left.",
    },
  ],
  examples: ["text-ring-basic", "text-ring-link", "text-ring-seal", "text-ring-around-a-button"],
  exampleTitles: {
    "text-ring-link": "A link, turned by scrolling",
    "text-ring-seal": "Over the corner of a picture",
    "text-ring-around-a-button": "Around a button",
  },
  props: [{ component: "TextRing", rows: textRingProps, inherits: renderNote("div") }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      reading: ["outside", "inside"],
      variant: ["plain", "card"],
    },
  },
  size: {
    limit: 3_300,
    why: "It draws a ring that closes without a seam before any script runs, for engines that read its length in different places, sets the words of joined and right-to-left scripts one by one, and turns by time, by scrolling, or by the pointer with a soft start and end.",
  },
  accessibility:
    'The words are read aloud once, however often they go round, and what turns is hidden from screen readers. As a link its name is the text, unless you give it an `aria-label`, and the focus ring goes round the whole circle. With `spin="always"` it moves for longer than five seconds: give people a button that sets `paused`, or let the page\'s scrolling or the pointer turn it, which needs none.',
  motion:
    "One transform turns the ring. It waits while it is off-screen or the tab is hidden. Under the pointer it runs up and glides to rest instead of starting with a jerk. With reduced motion it stands still, whatever `spin` says, with the first text in the middle of its top.",
} as const satisfies Item;
