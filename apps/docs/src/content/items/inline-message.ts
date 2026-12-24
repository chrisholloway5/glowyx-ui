import type { InlineMessageOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const inlineMessageProps: PropDocs<InlineMessageOwnProps> = {
  tone: {
    type: '"default" | "info" | "success" | "warning" | "error" | "loading"',
    default: '"default"',
    description:
      "The state it tells, which sets the icon. The default one has none, and loading turns.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "The size of the text: sm 13px, md 14px.",
  },
  icon: {
    type: "ReactNode",
    description: "Replaces the tone's icon. Pass null to show none.",
  },
  live: {
    type: 'false | "polite" | "assertive"',
    default: "false",
    description:
      "Has a screen reader read each new text: when it is quiet, or at once. Keep the message mounted, without children while there is nothing to say.",
  },
  toneLabel: {
    type: "string | null",
    default: '"Warning:" or "Error:"',
    description:
      "The word a screen reader reads before the text of a warning or an error. It is left out when the text begins with it. Translate it with your page, or pass null for none.",
  },
};

export default {
  kind: "component",
  id: "inline-message",
  title: "Inline Message",
  description: "One short line with a status icon, next to the thing it is about.",
  category: "feedback",
  keywords: ["status text", "saved", "saving", "hint", "inline alert", "feedback text"],
  imports: ["InlineMessage"],
  usage:
    'export function SaveState() {\n  return <InlineMessage tone="success">All changes saved</InlineMessage>;\n}',
  examples: [
    "inline-message-basic",
    "inline-message-tones",
    "inline-message-changing",
    "inline-message-in-a-table",
  ],
  notes: [
    {
      id: "changing",
      title: "When the text changes",
      text: "Many screen readers miss a message that is put on the page together with its text. So keep it there with `live` set and change what is in it. Without children it takes no room, and no gap in a row either.",
      code: '<InlineMessage live="polite" tone={failed ? "error" : "success"}>\n  {failed ? "Not saved" : saved ? "Saved" : null}\n</InlineMessage>',
    },
    {
      id: "field-errors",
      title: "The error of a field",
      text: "Use `FieldError` in a `Field` for that: it is tied to its control, and an Inline Message isn't.",
    },
  ],
  props: [{ component: "InlineMessage", rows: inlineMessageProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      tone: ["default", "info", "success", "warning", "error", "loading"],
      size: ["sm", "md"],
    },
  },
  accessibility:
    "A span without a role, or role status or alert with live. The icon is decorative, and toneLabel says what the icon of a warning or an error means. The text has the page's text colour, since not every status colour can be read at this size. A long text wraps and is never cut off.",
  motion: "The loading icon stands still when reduced motion is on, so let the words say it too.",
} as const satisfies Item;
