import type { ModelMarkOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ModelMarkOwnProps> = {
  name: {
    type: "string | null | undefined",
    description:
      'The model or its maker. The letters, the pattern and the tone "auto" come from it. Without one it draws a spark.',
  },
  initials: {
    type: "string",
    description: "Letters of your own instead. Two fit best, and no more than four are drawn.",
  },
  tone: {
    type: '"neutral" | "auto" | "primary" | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5"',
    default: '"neutral"',
    description:
      'The colour. "auto" takes one of the five of a chart, always the same one for a name.',
  },
  shape: {
    type: '"rounded" | "circle" | "hexagon"',
    default: '"rounded"',
    description: "The outline.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "16, 24, 32 or 40px. The smallest has room for one letter.",
  },
  pattern: {
    type: "boolean",
    default: "false",
    description:
      "Draws two circles and a line behind the letters, placed by the name, so that marks with the same letters still differ.",
  },
  decorative: {
    type: "boolean",
    default: "true",
    description:
      "Whether the name stands beside the mark, so that screen readers can pass over it. False makes it an image with that name.",
  },
  children: {
    type: "ReactNode",
    description: "A drawing in place of the letters, such as a logo you have the right to use.",
  },
};

export default {
  kind: "component",
  id: "model-mark",
  title: "Model Mark",
  description: "A neutral mark for a model or its maker, drawn from its name: no logos needed.",
  category: "ai",
  keywords: ["model icon", "model logo", "provider", "ai model", "llm", "monogram", "initials"],
  imports: ["ModelMark"],
  usage:
    'export function Model() {\n  return (\n    <span className="flex items-center gap-2">\n      <ModelMark name="Nova 3" /> Nova 3\n    </span>\n  );\n}',
  examples: [
    "model-mark-basic",
    "model-mark-in-a-list",
    "model-mark-pattern",
    "model-mark-shapes",
    "model-mark-own-drawing",
  ],
  exampleTitles: {
    "model-mark-in-a-list": "In a picker",
    "model-mark-pattern": "A pattern for names alike",
    "model-mark-shapes": "Shapes and sizes",
  },
  notes: [
    {
      id: "logos",
      title: "Why there are no logos",
      text: "Makers' logos are trademarks, with rules about their size, their colours and where they may stand. So the library ships none. If you may use one, put it inside: a picture fills the mark, an icon takes 60% of it.",
      code: '<ModelMark name="Nova 3">\n  <img src="/logos/nova.svg" alt="" />\n</ModelMark>',
    },
    {
      id: "letters",
      title: "The letters",
      text: '`modelInitials` gives them to you too: the first of the first two words, or the first two of a single word. A number counts as a word, so "Nova 3", "nova-3" and "acme/Nova3" are all N3. A Chinese, Japanese or Korean name gives its first character. It runs on a server.',
      code: 'modelInitials("Harbour Large"); // "HL"\nmodelInitials("Atlas"); // "AT"',
    },
    {
      id: "same-look",
      title: "Always the same",
      text: 'The same name gives the same letters, tone and pattern, on every page and on the server. Spelling makes no difference: "Nova 3" and "nova-3" look alike. For one colour for each maker, choose a `tone` yourself.',
    },
  ],
  props: [{ component: "ModelMark", rows: props, inherits: renderNote("span") }],
  variants: {
    // Not "auto": it looks like one of the others.
    axes: {
      shape: ["rounded", "circle", "hexagon"],
      size: ["xs", "sm", "md", "lg"],
      tone: ["neutral", "primary", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
      pattern: ["off", "on"],
    },
  },
  accessibility:
    "The mark is hidden from screen readers, because the name stands beside it. Where it doesn't, pass decorative={false}: then it is an image with the name. The letters have at least 4.5:1 on every tone, in light and dark. Two makers may share a colour, so never let the mark alone say which model it is. In forced colours the outline and the letters stay.",
  variables: [
    {
      name: "--glowyx-model-mark-radius",
      type: "radius",
      default: "33%",
      description: "The corner of a `rounded` one.",
    },
  ],
} as const satisfies Item;
