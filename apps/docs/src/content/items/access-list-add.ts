import type { AccessListAddOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AccessListAddOwnProps> = {
  picker: {
    type: "(props: { value: string[]; onValueChange }) => ReactNode",
    description: "Draws the field in which people are chosen, such as a Multi Select.",
  },
  onAdd: {
    type: "(ids: string[], right: string, note: string) => unknown",
    description: "Adds them. A rejected promise keeps what was entered and shows its message.",
  },
  rights: {
    type: "{ id: string; label: string; hint?: string }[]",
    description: "What can be given.",
  },
  defaultRight: {
    type: "string",
    description:
      "The right chosen at first, and again when the chosen one is no longer offered. Default the first one.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text and the controls.",
  },
  labels: {
    type: "Partial<AccessListLabels>",
    description: "The words, for another language: note, newRight, add, added, nobody and failed.",
  },
};

export default {
  kind: "component",
  id: "access-list-add",
  title: "Access List Add",
  description: "Adds people to who has access, with a right and a note.",
  category: "data-display",
  keywords: ["invite people", "add members", "share with", "add collaborators"],
  imports: ["AccessListAdd"],
  clientUsage: true,
  usage:
    'export function Invite() {\n  return <AccessListAdd rights={[{ id: "view", label: "Can view" }]} picker={() => null} onAdd={() => {}} />;\n}',
  examples: ["access-list-add-basic"],
  notes: [
    { id: "server", title: "Check on the server", text: "Your server decides who may add whom." },
  ],
  props: [{ component: "AccessListAdd", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes through the people, the note, the right and the button." },
    { keys: "Enter", action: "In the button: adds." },
  ],
  accessibility: "A form. Adding is said, and what is missing or refused is read at once.",
} as const satisfies Item;
