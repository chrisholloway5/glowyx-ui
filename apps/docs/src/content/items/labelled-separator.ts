import type { SeparatorOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const separatorProps: PropDocs<SeparatorOwnProps> = {
  variant: {
    type: '"solid" | "dashed" | "fade"',
    default: '"solid"',
    description:
      "How the line is drawn, with or without words. fade runs out towards the ends, and is a solid line in forced colours.",
  },
  labelPosition: {
    type: '"start" | "center" | "end"',
    default: '"center"',
    description:
      "Where the words stand. At the start or the end a short line stays on their outer side.",
  },
};

export default {
  kind: "component",
  id: "labelled-separator",
  title: "Labelled Separator",
  description: 'A line with a word in it: "or" between two ways to sign in, or a date in a chat.',
  category: "layout",
  keywords: [
    "divider with text",
    "or divider",
    "separator",
    "hr",
    "date divider",
    "unread messages",
    "show more",
    "dashed line",
  ],
  // The part is a file of its own, and the line it stands in is Separator.
  needs: ["separator"],
  imports: ["Separator", "SeparatorLabel"],
  usage:
    "export function OrDivider() {\n  return (\n    <Separator>\n      <SeparatorLabel>or</SeparatorLabel>\n    </Separator>\n  );\n}",
  examples: [
    "labelled-separator-or",
    "labelled-separator-date",
    "labelled-separator-action",
    "labelled-separator-vertical",
    "labelled-separator-looks",
  ],
  exampleTitles: {
    "labelled-separator-or": "Between two ways to sign in",
    "labelled-separator-date": "A day in a chat",
    "labelled-separator-action": "Show more",
    "labelled-separator-vertical": "Between two columns",
    "labelled-separator-looks": "Variants and positions",
  },
  notes: [
    {
      id: "colours",
      title: "Your own colours and sizes",
      text: "The words take their colour and size from the Separator, so classes for text go on either part. With words in it, a `bg-` class on the Separator fills the whole strip. The lines are drawn in the border colour, so give them another one there. They still show in forced colours that way.",
      code: '<Separator className="text-primary [--border:var(--primary)]">\n  <SeparatorLabel>New</SeparatorLabel>\n</Separator>',
    },
    {
      id: "buttons",
      title: "A button in the line",
      text: "`render={<button />}` gives quiet words to press, with a focus ring and at least 24px to hit. For a button with a look of its own, put a Button straight into the Separator, without a SeparatorLabel.",
      code: '<Separator>\n  <Button size="sm" variant="outline">\n    Load earlier messages\n  </Button>\n</Separator>',
    },
    {
      id: "no-words",
      title: "When there are no words",
      text: 'Without children, or with `null`, `false` or `""`, a Separator is the plain line. It can\'t look into a component, so decide outside it: `{count > 0 && <SeparatorLabel>{count} new</SeparatorLabel>}`.',
    },
  ],
  props: [
    {
      component: "Separator",
      rows: separatorProps,
      inherits: everyPropOf("separator", "Base UI Separator"),
    },
    {
      component: "SeparatorLabel",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("span"),
    },
  ],
  // "none" is a Separator without words, which draws all three variants too.
  variants: {
    axes: {
      variant: ["solid", "dashed", "fade"],
      labelPosition: ["none", "start", "center", "end"],
      orientation: ["horizontal", "vertical"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "Presses the words when they are rendered as a button." },
  ],
  accessibility:
    "Screen readers skip what is inside a separator role. So with words the element has no role: its two lines are hidden, and the words are read in their place. Render them as a heading where they start a section, such as a day in a chat. Without words it has role separator and its orientation, as before.",
} as const satisfies Item;
