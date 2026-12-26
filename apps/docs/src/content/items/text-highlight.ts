import type { TextHighlightOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<TextHighlightOwnProps> = {
  variant: {
    type: '"marker" | "underline" | "block" | "fade"',
    default: '"marker"',
    description:
      "marker is a band over the lower two thirds of the line, underline a thick line under the words, block a band as high as the letters. fade is a soft glow that comes up all at once, for lines with some room between them.",
  },
  tone: {
    type: '"cobalt" | "sun" | "coral" | "success" | "neutral"',
    default: '"sun"',
    description: "The colour. sun is a pale yellow.",
  },
  color: {
    type: "string",
    description:
      "Any other colour, at full strength: it is thinned as the tones are, by day and by night. Check the contrast of your own.",
  },
  trigger: {
    type: '"view" | "hover" | "none"',
    default: '"view"',
    description:
      "view runs once the words are seen. hover shows the band while the link or button around the words is hovered or focused, or the words themselves when there is none. none has it there from the start.",
  },
  direction: {
    type: '"start" | "end"',
    default: '"start"',
    description: "The side it grows from, in reading direction. It means nothing to fade.",
  },
  duration: {
    type: "number",
    default: "0.6",
    description:
      "Seconds for each line the words stand on. All lines together take 1.5 seconds at the most, or one duration if that is longer.",
  },
  delay: { type: "number", default: "0", description: "Seconds to wait before it starts." },
  replay: {
    type: "boolean",
    default: "false",
    description: "Runs again each time the words come back into view.",
  },
  order: {
    type: "number",
    default: "0",
    description:
      "Its turn among several that are seen together, from 0. Each turn waits for one duration, so give them all the same.",
  },
};

export default {
  kind: "effect",
  id: "text-highlight",
  title: "Text Highlight",
  description: "Runs a marker over key words when the reader reaches them.",
  category: "text-effects",
  keywords: ["marker", "highlighter", "mark", "underline animation", "key phrase", "emphasis"],
  imports: ["TextHighlight"],
  usage:
    "export function Terms() {\n  return (\n    <p>\n      You can cancel <TextHighlight>until the evening before</TextHighlight>.\n    </p>\n  );\n}",
  examples: [
    "text-highlight-key-phrase",
    "text-highlight-three-in-turn",
    "text-highlight-long-phrase",
    "text-highlight-tones",
    "text-highlight-links",
  ],
  exampleTitles: {
    "text-highlight-key-phrase": "One phrase",
    "text-highlight-three-in-turn": "Three in turn",
    "text-highlight-long-phrase": "Over several lines",
    "text-highlight-tones": "The five tones",
    "text-highlight-links": "On links",
  },
  notes: [
    {
      id: "how-much",
      title: "How much to mark",
      text: "One phrase in a paragraph, three at the most. When half of the words are marked, nothing stands out. To mark what somebody searched for, take Search Highlight, which finds the words itself.",
    },
    {
      id: "headings",
      title: "In a heading",
      text: "Take marker, underline or block where the lines are close together, as in most headings. With fade the glows of two such lines overlap in a bright seam, where the contrast can fall below 4.5:1 in dark mode.",
    },
    {
      id: "inside",
      title: "What it can hold",
      text: "Any inline content: bold words, links, code. The band is a background, so an element inside with a background of its own covers it. A heading or a paragraph goes around the highlight and not into it.",
    },
    {
      id: "hover",
      title: "With hover",
      text: "A finger can't hover, so on a phone there is no band until the Tab key of a keyboard brings the focus. Use it where the words are a link anyway, and `view` where the band says something. On a button with a fill, the words change to the page's text colour while the band is there, so keep it to links and plain buttons.",
    },
  ],
  props: [
    {
      component: "TextHighlight",
      rows,
      inherits: {
        ...renderNote("span"),
        text: "Also takes any attribute of a mark element. More on render in",
      },
    },
  ],
  // trigger and direction change how it comes, and all of them look the same once it is there.
  variants: {
    axes: {
      variant: ["marker", "underline", "block", "fade"],
      tone: ["cobalt", "sun", "coral", "success", "neutral"],
    },
  },
  accessibility:
    "It is a native mark element. Most screen readers don't mention marks, so the sentence has to say what matters without the colour. The words can be read before the band comes and while it runs. On every tone they keep 4.5:1 in light and dark mode, also in a muted paragraph, except with fade on tight lines. Forced colours use the system's own colours for marked text.",
  motion:
    "It runs once, when it is first seen, and no letter moves. It starts without JavaScript. With reduced motion, and on paper, the band is there from the start.",
  variables: [
    {
      name: "--glowyx-text-highlight-radius",
      type: "radius",
      default: "0.18em",
      description: "The corner of the colour behind the words, but for an `underline`.",
      part: ">mark",
    },
    {
      name: "--glowyx-text-highlight-line",
      default: "0.18em",
      description: "How thick an `underline` is.",
      part: ">mark",
    },
  ],
} as const satisfies Item;
