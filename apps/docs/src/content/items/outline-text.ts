import type { OutlineTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<OutlineTextOwnProps> = {
  children: {
    type: "string | number | (string | number)[]",
    description: "The words, as plain text.",
  },
  fill: {
    type: '"none" | "view" | "hover" | "scroll" | "pointer"',
    default: '"none"',
    description:
      "When ink runs into the letters. view runs once they are seen. hover fills them while the link or button around them is hovered or focused, or the words themselves when there is none. scroll follows the scrolling. pointer lights a round patch near the pointer.",
  },
  filled: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the letters full whatever fill says, as for the current item of a menu. With fill none or hover the ink runs in and out as it changes.",
  },
  direction: {
    type: '"start" | "end" | "up" | "down"',
    default: '"start"',
    description:
      "The way the ink runs. start is from the start of the line in reading direction. It means nothing to none and pointer.",
  },
  thickness: {
    type: '"thin" | "medium" | "thick"',
    default: '"medium"',
    description:
      "How heavy the line is: 0.012, 0.02 or 0.04 of the type's size. It is never under a pixel, so thin and medium are the same below 50 px.",
  },
  surface: {
    type: "string",
    default: "the page's background",
    description:
      "The colour inside the empty letters. Give the colour of what they stand on, such as var(--card).",
  },
  color: {
    type: "string",
    default: "the text's own",
    description: "The colour of the line and the ink.",
  },
  reach: {
    type: "number",
    default: "120",
    description: "With pointer, how far the ink reaches from the pointer, in px.",
  },
  duration: {
    type: "number",
    default: "0.8",
    description: "Seconds the ink takes to run in, with view and hover and as filled changes.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "With view, seconds to wait before it starts.",
  },
  replay: {
    type: "boolean",
    default: "false",
    description: "With view, runs again each time the words come back into view.",
  },
};

export default {
  kind: "effect",
  id: "outline-text",
  title: "Outline Text",
  description: "Outlined letters that fill with ink on view, hover or scroll, or near the pointer.",
  category: "text-effects",
  keywords: ["text stroke", "stroke text", "hollow text", "outlined heading", "fill on scroll"],
  imports: ["OutlineText"],
  usage:
    'export function Headline() {\n  return (\n    <h1 className="font-extrabold text-7xl">\n      Chairs made <OutlineText>slowly</OutlineText>\n    </h1>\n  );\n}',
  examples: [
    "outline-text-headline",
    "outline-text-menu",
    "outline-text-footer",
    "outline-text-steps",
    "outline-text-pointer",
  ],
  exampleTitles: {
    "outline-text-headline": "One word of a headline",
    "outline-text-menu": "A menu that fills on hover",
    "outline-text-footer": "A name that fills by scrolling",
    "outline-text-steps": "Numbers on cards",
    "outline-text-pointer": "Near the pointer",
  },
  notes: [
    {
      id: "size",
      title: "How large",
      text: "Use it from 32 px up, in a heavy weight. Thin contours are harder to read than solid letters, so keep them for a word or two, and for words that nobody needs in order to go on. The line lies around the letters, so they come closer together: leave out `tracking-tight` on them.",
    },
    {
      id: "surface",
      title: "On a card or a picture",
      text: 'The letters of many fonts are drawn from shapes that overlap, and a plain CSS outline shows the lines that cross inside them. Here the inside is painted over those lines in the colour of `surface`. On a card give it `surface="var(--card)"`. On a picture or a gradient there is no such colour: `surface="transparent"` lets it through, and the crossing lines with it, unless the font has none. Most fonts with a file for each weight have none, and most variable fonts do.',
    },
    {
      id: "lines",
      title: "Over several lines",
      text: "Words without `fill` and `filled` are ordinary inline text and break into lines with the sentence. With either of them they are one box, whose lines all fill at the same time. So fill a word or a whole heading, not half a sentence.",
    },
    {
      id: "touch",
      title: "On a phone",
      text: "A finger can't hover, so with `hover` and `pointer` the letters stay outlined there. Take `view` or `scroll` where the ink should be seen by everybody.",
    },
  ],
  props: [{ component: "OutlineText", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      fill: ["none", "view", "hover", "scroll", "pointer"],
      thickness: ["thin", "medium", "thick"],
      direction: ["start", "end", "up", "down"],
      state: ["empty", "filled"],
    },
    except: [
      {
        when: { fill: ["none", "pointer"], direction: ["end", "up", "down"] },
        why: "No ink runs through the letters, so it has no direction.",
      },
      {
        when: { fill: ["none", "view", "scroll", "pointer"], state: ["filled"] },
        why: "Full letters look the same whatever filled them. They are shown once, with hover.",
      },
      {
        when: { state: ["filled"], direction: ["end", "up", "down"] },
        why: "Full letters don't show which way the ink came.",
      },
    ],
  },
  accessibility:
    "The words are ordinary text: they are read, found and copied once. The ink is hidden from screen readers. The line needs a contrast of 4.5:1 with what is around it, which the theme's text colour has; check a colour of your own. The state of a menu isn't told by the ink, so give the current link aria-current. Forced colours show normal letters.",
  motion:
    "With view the ink runs in once, when the words are first seen, and it starts without JavaScript. With hover it turns back from where it is. With scroll the letters are full until the script runs, so keep it for words below the first screen. With reduced motion the letters are full at once with view and scroll, hover switches without a run, and the pointer lights nothing. On paper the outline is printed without its ink.",
  variables: [
    {
      name: "--glowyx-outline-text-line",
      default: "max(1px, 0.02em)",
      description: "How thick the line round the letters is.",
      part: ">span",
    },
  ],
} as const satisfies Item;
