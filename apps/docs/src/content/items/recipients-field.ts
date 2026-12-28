import type { RecipientsFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<RecipientsFieldOwnProps> = {
  value: { type: "Partial<Recipients>", description: "Who the email goes to: to, cc and bcc." },
  defaultValue: {
    type: "Partial<Recipients>",
    description: "Who is there to begin with, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: Recipients, details) => void",
    description: 'details.reason is "add", "remove", "move", "expand" or "paste".',
  },
  load: {
    type: "({ query, signal }) => Promise<{ items: Recipient[] }>",
    description: "Suggests people and groups for what is typed.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what load threw. Without it, that goes to the console.",
  },
  inside: {
    type: "readonly string[] | (recipient) => boolean",
    description: "Your own domains, or whether somebody is one of yours. Others are marked.",
  },
  max: {
    type: "number",
    description:
      "How many chips there can be on all lines together. What finds no room stays in the box.",
  },
  showCc: {
    type: "boolean",
    description: "Whether the line Copy shows. It always shows while it holds somebody.",
  },
  defaultShowCc: { type: "boolean", default: "false", description: "Whether it shows at first." },
  showBcc: {
    type: "boolean",
    description: "Whether the line Hidden copy shows. It always shows while it holds somebody.",
  },
  defaultShowBcc: { type: "boolean", default: "false", description: "Whether it shows at first." },
  name: {
    type: "{ to?: string; cc?: string; bcc?: string }",
    description: "The names in a form, which gets one entry for each address of a line.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The height of the text." },
  disabled: { type: "boolean", default: "false", description: "Whether it is out of use." },
  readOnly: { type: "boolean", default: "false", description: "Whether the recipients are fixed." },
  labels: { type: "Partial<RecipientsFieldLabels>", description: "The words, English by default." },
};

export default {
  kind: "component",
  id: "recipients-field",
  title: "Recipients Field",
  description:
    "To, Copy and Hidden copy of an email, with addresses as chips and outsiders marked.",
  category: "forms",
  keywords: ["email recipients", "to cc bcc", "mail composer", "address chips", "invite by email"],
  imports: ["RecipientsField"],
  usage:
    'export function Mail() {\n  return (\n    <form>\n      <RecipientsField\n        inside={["example.com"]}\n        name={{ to: "to", cc: "cc", bcc: "bcc" }}\n      />\n    </form>\n  );\n}',
  examples: ["recipients-field-basic", "recipients-field-groups", "recipients-field-outsiders"],
  exampleTitles: {
    "recipients-field-groups": "Groups and suggestions",
    "recipients-field-outsiders": "People from outside",
  },
  notes: [
    {
      id: "sends-nothing",
      title: "It sends nothing",
      text: "It writes no subject or body, and asks no server whether an address exists. It checks only the shape of an address.",
    },
    {
      id: "form",
      title: "In a form",
      text: "A chip that isn't an address stays, so that it can be put right, but the form leaves it out. A group is sent with its own address. What still stands in the box is taken when the form is sent.",
    },
  ],
  props: [{ component: "RecipientsField", rows, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md", "lg"], state: ["empty", "chosen", "disabled"] } },
  keyboard: [
    { keys: "Enter or comma", action: "Makes a chip of what was typed." },
    {
      keys: "Arrow Left or Backspace",
      action: "From the start of the box, goes to the last chip.",
    },
    {
      keys: "Arrow Left or Arrow Right",
      action: "Moves between the chips; swapped right to left.",
    },
    { keys: "Delete or Backspace", action: "Removes the chip." },
    { keys: "Enter", action: "On a chip, puts it back into the box to be put right." },
    {
      keys: "F2 or the context menu key",
      action: "Opens the menu: edit, move, take apart, remove.",
    },
  ],
  accessibility:
    "Each line is a group named by its label, with a box. A chip reads name, address and what is special: not an address, outside, or a group. Adding, removing and moving are said once. Dragging has the menu beside it.",
  motion: "A chip that is there already flashes once, without movement.",
} as const satisfies Item;
