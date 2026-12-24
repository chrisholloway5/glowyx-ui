import type { FitTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<FitTextOwnProps> = {
  by: {
    type: '"width" | "box"',
    default: '"width"',
    description:
      "What the text fills: the width of the place it is in, on one line; or a box, on as many lines as make it largest. A box needs a height of its own.",
  },
  min: {
    type: "number",
    default: "16, or 12 without grow",
    description:
      "The smallest size, in px at the browser's normal text size. A text that is too long even then wraps.",
  },
  max: {
    type: "number",
    default: "160, or the text around it without grow",
    description: "The largest size, in the same px.",
  },
  lines: {
    type: "number",
    description: 'With by="box": at most so many lines. By default as many as it takes.',
  },
  grow: {
    type: "boolean",
    default: "true",
    description:
      "false keeps the size and weight of the text around it, and only shrinks what is too long.",
  },
  eachLine: {
    type: "boolean",
    default: "false",
    description:
      "Fits each line by itself, as on a poster. A line is a child, or what stands between two line breaks of a text. It goes by the width.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where the text stands when it doesn't fill the place.",
  },
  weight: {
    type: '"normal" | "medium" | "semibold" | "bold"',
    description:
      "The weight. By default that of headings, and without grow that of the text around it.",
  },
  tone: {
    type: '"default" | "muted" | "primary" | "success" | "warning" | "error" | "inherit"',
    description: "The colour. By default that of the text around it.",
  },
};

export default {
  kind: "component",
  id: "fit-text",
  title: "Fit Text",
  description: "Sizes a headline, name or number so that it just fills its width or box.",
  category: "typography",
  keywords: [
    "fit text to container",
    "auto font size",
    "shrink to fit",
    "responsive headline",
    "poster",
    "big number",
    "name badge",
  ],
  imports: ["FitText"],
  usage:
    "export function Title() {\n  return (\n    <FitText render={<h1 />} min={24} max={160}>\n      Garden Fair\n    </FitText>\n  );\n}",
  examples: ["fit-text-headline", "fit-text-poster", "fit-text-name-badge", "fit-text-tile"],
  exampleTitles: {
    "fit-text-headline": "A headline as wide as its column",
    "fit-text-poster": "Each line fills the width",
    "fit-text-name-badge": "Long names that shrink",
    "fit-text-tile": "Figures in tiles",
  },
  notes: [
    {
      id: "width",
      title: "Give it a width",
      text: "It fills the width it is given and never makes one. In a column that is all there is to it. In a flex row, or in something as wide as what is in it, it would have none: give it `flex-1`, or give the box around it a width.",
      code: '<div className="flex items-center gap-4">\n  <Avatar />\n  <FitText grow={false} className="flex-1">\n    {name}\n  </FitText>\n</div>',
    },
    {
      id: "changing-numbers",
      title: "Numbers that change",
      text: "A figure that changes each second would change its size with each new width of its digits. Give all digits one width with `tabular-nums`, and use `grow={false}` with a size of your own: then only a figure that gets too long becomes smaller.",
      code: '<div className="text-6xl">\n  <FitText grow={false} className="tabular-nums">\n    {seconds}\n  </FitText>\n</div>',
    },
    {
      id: "min",
      title: "Choose min for reading",
      text: "A long title in a narrow column gets small before it wraps. Set `min` to the smallest size at which it still is a title there: 24 or more for a headline. `min` and `max` grow with the text size that readers have set in their browser.",
    },
    {
      id: "first-picture",
      title: "Before the script runs",
      text: "A server can't measure a text. It sends a size that goes by the letters and the width of the place, a little small rather than too large, and the browser corrects it before the page wakes up. Browsers with CSS `text-fit` have the exact size from the start.",
    },
  ],
  props: [{ component: "FitText", rows, inherits: renderNote("div") }],
  variants: {
    axes: { by: ["width", "box"], grow: ["true", "false"], lines: ["together", "each"] },
    except: [
      {
        when: { by: ["box"], lines: ["each"] },
        why: "Lines that each fill the width fill no height.",
      },
    ],
  },
  accessibility:
    "Only the size of the font changes: the text stays one text in the element you render, and lines that are fitted each by itself are read as one sentence. Sizes are written in rem. When a reader doubles the browser's text, min doubles too, and a text that no longer fits wraps: nothing is cut off or squeezed.",
  motion:
    "Nothing moves. Browsers with CSS text-fit do it alone. Elsewhere the text is measured once, and from then on its size is a part of the width in CSS, so it follows a window that is dragged without a script.",
} as const satisfies Item;
