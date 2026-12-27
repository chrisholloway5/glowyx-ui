import type { CalloutOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const calloutProps: PropDocs<CalloutOwnProps> = {
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "What it is about, which sets the colour and the icon. The default one is grey and has no icon.",
  },
  variant: {
    type: '"soft" | "outline" | "solid" | "plain"',
    default: '"soft"',
    description:
      "How much it stands out: a tint, a line around it, filled with the tone, or only a rule at its start.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text, 13, 14 or 16px, and the padding and icon that go with it.",
  },
  icon: {
    type: "ReactNode",
    description: "Replaces the tone's icon. Pass null to show none.",
  },
  toneLabel: {
    type: "string | null",
    default: '"Warning:" or "Error:"',
    description:
      "The word a screen reader reads before the text, since the colour says nothing to it. The other tones have none until you give them one. Translate it with your page, and pass null when your title says it already.",
  },
};

export default {
  kind: "component",
  id: "callout",
  title: "Callout",
  description: "A note, tip or warning set apart from the text around it, part of the page.",
  category: "feedback",
  keywords: ["note", "admonition", "tip", "warning", "info box", "notice", "aside"],
  imports: ["Callout", "CalloutContent", "CalloutTitle"],
  usage:
    'export function RenameNote() {\n  return (\n    <Callout tone="warning">\n      <CalloutTitle>Links will break</CalloutTitle>\n      <CalloutContent>\n        Renaming a project changes its address. Links to the old one stop working.\n      </CalloutContent>\n    </Callout>\n  );\n}',
  examples: [
    "callout-basic",
    "callout-tones",
    "callout-looks",
    "callout-in-prose",
    "callout-foldable",
    "callout-with-actions",
  ],
  notes: [
    {
      id: "callout-or-alert",
      title: "Callout or Alert",
      text: "A Callout is written into the page and is there when it opens. An Alert says that something has just happened, and a screen reader reads it out as it appears. With Alerts for the notes of a page, a screen reader would begin by reading all of them.",
    },
    {
      id: "headings",
      title: "A title in the page's outline",
      text: "`CalloutTitle` is a `div`. Render it as a heading where people should find it in the outline of the page:",
      code: "<CalloutTitle render={<h3 />}>Before you start</CalloutTitle>",
    },
    {
      id: "prose",
      title: "Inside prose",
      text: "Paragraphs, lists, code blocks and links in a Callout are styled by the Callout, also inside the `prose` class of Tailwind's typography plugin, whose colours can't be read on every tone. Links have the colour of the text and an underline. A class on any of them wins. For a table that may be wider than the Callout, use `Table`, which scrolls.",
    },
    {
      id: "buttons",
      title: "Buttons on a solid callout",
      text: "Outline, ghost and link Buttons take the text colour of a solid Callout. Leave the default variant out of one with the tone `brand`: it has the same fill.",
    },
  ],
  props: [{ component: "Callout", rows: calloutProps, inherits: partsNote }],
  variants: {
    axes: {
      variant: ["soft", "outline", "solid", "plain"],
      tone: ["default", "brand", "info", "success", "warning", "error"],
      size: ["sm", "md", "lg"],
    },
  },
  accessibility:
    'Has role note, and is never announced by itself. For a landmark that people can jump to, pass role="region" and aria-labelledby with the id of the CalloutTitle. The icon is decorative, and toneLabel puts its meaning into words. A code block that scrolls needs a name and a Tab stop of its own: give the pre tabIndex={0}, role="region" and an aria-label.',
  variables: [
    {
      name: "--glowyx-callout-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the box.",
    },
    {
      name: "--glowyx-callout-pad",
      default: "1rem",
      description: "The space between the edge and the words, but for `plain`.",
    },
  ],
} as const satisfies Item;
