import type { WatermarkOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<WatermarkOwnProps> = {
  text: {
    type: "string | string[]",
    description: "The word that repeats, or up to three lines. An empty one draws nothing.",
  },
  image: {
    type: "string",
    description:
      "The address of a picture, or a data URL. It stands above the text, or alone without one, and keeps its own colours.",
  },
  label: {
    type: "string",
    description:
      "What a screen reader says before the content. Without it, the text. Give one to an image without a text.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Letters of 14, 18 or 24px, which grow with the page's text size.",
  },
  gap: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The room between the marks.",
  },
  tone: {
    type: '"default" | "brand" | "error"',
    default: '"default"',
    description: "The colour: that of the text, the brand's, or red.",
  },
  strength: {
    type: "number",
    default: "0.08",
    description:
      "How dark the marks are, from 0.04 to 0.2. Dark mode adds a quarter, since light on dark is seen less. Above 0.12 over text, the console warns in development.",
  },
  angle: {
    type: "number",
    default: "-22",
    description: "How far the marks lean, in degrees. Less than 0 goes up to the right.",
  },
  layer: {
    type: '"over" | "under"',
    default: '"over"',
    description:
      "over lies on everything, pictures and cards too. under lies behind the content, so what has a background of its own covers it.",
  },
  print: {
    type: 'boolean | "only"',
    default: "true",
    description:
      "false leaves the marks off paper, only shows them on paper and not on the screen.",
  },
};

export default {
  kind: "component",
  id: "watermark",
  title: "Watermark",
  description: "Repeats a word such as Draft or Confidential faintly over what it covers.",
  category: "feedback",
  keywords: ["draft", "confidential", "copy", "proof", "stamp", "background text", "print"],
  imports: ["Watermark"],
  usage:
    'export function Contract() {\n  return (\n    <Watermark text="Draft" className="rounded-lg border border-border p-6">\n      The rent is due on the first working day of each month.\n    </Watermark>\n  );\n}',
  examples: [
    "watermark-basic",
    "watermark-person",
    "watermark-image",
    "watermark-scrolling",
    "watermark-print",
  ],
  exampleTitles: {
    "watermark-person": "Who is looking, and when",
    "watermark-image": "A mark of your own",
    "watermark-print": "Only on paper",
  },
  notes: [
    {
      id: "no-protection",
      title: "It protects nothing",
      text: "A watermark tells people what they are looking at. Whoever can open the page can take it away, and can still copy the text. What nobody may see mustn't be sent to the browser.",
    },
    {
      id: "scrolling",
      title: "Content that scrolls",
      text: "The marks are as high as the Watermark. Put it inside the box that scrolls, and they go on to the end. When the Watermark itself scrolls, only the first screen is marked.",
      code: '<ScrollArea className="h-80">\n  <Watermark text="Draft">…</Watermark>\n</ScrollArea>',
    },
    {
      id: "readable",
      title: "Keep the text readable",
      text: 'Over small text stay at the default strength or below. For a stronger mark use `layer="under"`, which leaves the letters in front.',
    },
  ],
  props: [{ component: "Watermark", rows, inherits: renderNote("div") }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      gap: ["sm", "md", "lg"],
      tone: ["default", "brand", "error"],
      layer: ["over", "under"],
    },
    except: [
      {
        when: { layer: ["under"], size: ["sm", "lg"] },
        why: "Behind plain text it looks as it does in front, so it is drawn once.",
      },
      {
        when: { layer: ["under"], gap: ["sm", "lg"] },
        why: "Behind plain text it looks as it does in front, so it is drawn once.",
      },
      {
        when: { layer: ["under"], tone: ["brand", "error"] },
        why: "Behind plain text it looks as it does in front, so it is drawn once.",
      },
    ],
  },
  panel: {
    controls: {
      Watermark: { strength: { range: [0.04, 0.2, 0.01] }, angle: { range: [-60, 60, 1] } },
    },
  },
  accessibility:
    "The marks are hidden from screen readers, which hear the text once, before the content. The marks can't be pressed or selected. In forced colours the text stands as one line at the top instead.",
  motion: "Nothing moves.",
} as const satisfies Item;
