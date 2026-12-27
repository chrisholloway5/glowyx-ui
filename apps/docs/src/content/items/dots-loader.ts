import type { DotsLoaderOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { loaderColour, loaderRows, loaderStatus } from "../shared/loaders.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DotsLoaderOwnProps> = {
  variant: {
    type: '"fade" | "bounce" | "scale" | "slide"',
    default: '"fade"',
    description:
      "How the dots move, one after another. In slide the last one leaves as a new one comes, along the text.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Dots of 3, 4, 6 or 10px in a box 12, 16, 24 or 40px high. They grow with the reader's text. inline ignores it.",
  },
  count: { type: "3 | 4 | 5", default: "3", description: "How many dots there are." },
  inline: {
    type: "boolean",
    default: "false",
    description:
      "Sets the dots behind a word, on its baseline and as large as its full stops. It is decorative then, unless you say otherwise.",
  },
  ...loaderRows,
  decorative: { ...loaderRows.decorative, default: "false, and true with inline" },
};

export default {
  kind: "component",
  id: "dots-loader",
  title: "Dots Loader",
  description: "Three dots that move while something is on its way.",
  category: "feedback",
  keywords: ["loading dots", "ellipsis", "three dots", "saving", "typing", "waiting", "busy"],
  imports: ["DotsLoader"],
  usage: "export function Loading() {\n  return <DotsLoader />;\n}",
  examples: ["dots-loader-basic", "dots-loader-inline", "dots-loader-in-a-button"],
  exampleTitles: {
    "dots-loader-basic": "Four ways to move",
    "dots-loader-inline": "After a word",
    "dots-loader-in-a-button": "In place of a button's label",
  },
  notes: [
    {
      id: "inline",
      title: "After a word",
      text: "Write the dots right behind the word, without a space: they bring their own, and stay on its line. They are as wide whatever they show, so a centred text doesn't wobble as it does when full stops are added one by one.",
      code: '<p role="status">\n  Saving\n  <DotsLoader inline />\n</p>',
    },
    loaderColour,
  ],
  props: [{ component: "DotsLoader", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["fade", "bounce", "scale", "slide"],
      size: ["xs", "sm", "md", "lg"],
      count: [3, 4, 5],
    },
  },
  accessibility: `${loaderStatus} Behind a word it says nothing, because the word does: put role status on the text around both if it appears while people wait.`,
  motion:
    "A round takes 1.2 seconds, with a rest at its end. Bouncing dots stay inside the box, so nothing below them moves and no button cuts them off. It is CSS on transform and opacity alone, which goes on while the page's script is busy. With reduced motion the dots stand still.",
} as const satisfies Item;
