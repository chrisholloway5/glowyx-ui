import type { AccessListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AccessListOwnProps> = {
  entries: {
    type: "AccessEntry[]",
    default: "[]",
    description:
      'Who has access: { id, kind, name, src?, detail?, right, inherited?, until?, pending? }. kind is "person", "group" or "guest".',
  },
  rights: {
    type: "{ id: string; label: string; hint?: string }[]",
    default: "[]",
    description: "What can be given.",
  },
  onRightChange: {
    type: "(id: string, right: string) => unknown",
    description:
      "Runs when a right is chosen. Give a promise: the row shows the choice and waits, and a refusal brings the old right back with its message. Without a promise the row shows what your entries say. Without it the rights are text.",
  },
  onRemove: {
    type: "(id: string) => unknown",
    description:
      "Removes an entry. It shows the button. A promise keeps the row waiting, and a refusal keeps the entry.",
  },
  owner: {
    type: "string",
    description: "The id of the right that owns. The last person with it can't lose it.",
  },
  self: {
    type: "string",
    description: "The id of the entry of whoever looks. Changing it asks first.",
  },
  readOnly: { type: "boolean", default: "false", description: "Text in place of the selects." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text and the controls.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of days." },
  timeZone: {
    type: "string",
    description: "Whose day it is. Default: that of DateSettingsProvider, else the visitor's.",
  },
  now: {
    type: "InstantLike",
    description: "The time on the server, for what has ended. It keeps the first picture right.",
  },
  labels: {
    type: "Partial<AccessListLabels>",
    description:
      "The words, for another language: list, empty, you, guest, group, pending, from, until, ended, saving, rightOf, remove, changed, removed, lastOwner, failed, ownTitle, ownText, ownAction, leaveTitle, leaveAction and ownCancel.",
  },
};

export default {
  kind: "component",
  id: "access-list",
  title: "Access List",
  description: "Who may see or change something: people and groups, each with a right.",
  category: "data-display",
  keywords: [
    "share dialog",
    "permissions list",
    "who has access",
    "collaborators",
    "member access",
  ],
  imports: ["AccessList"],
  usage:
    'export function Sharing() {\n  return (\n    <AccessList\n      entries={[{ id: "a", kind: "person", name: "Ana Silva", right: "view" }]}\n      rights={[{ id: "view", label: "Can view" }]}\n    />\n  );\n}',
  examples: [
    "access-list-basic",
    "access-list-link",
    "access-list-last-owner",
    "access-list-guests",
  ],
  exampleTitles: {
    "access-list-link": "With a link, read only",
    "access-list-last-owner": "The last owner, and one's own right",
    "access-list-guests": "Guests, invited and ending",
  },
  notes: [
    {
      id: "server",
      title: "It protects nothing",
      text: "Your server has to refuse what a person may not do, also to the last owner. The list only says so before anybody tries.",
    },
    {
      id: "same-name",
      title: "Two people with one name",
      text: "Give each entry a detail, such as an address. It is shown below the name, and a screen reader reads it with the right and the button of the row.",
    },
    {
      id: "open",
      title: "Put an open link first",
      text: "Access List Link goes above the list, so that whoever opens it sees that others get in. Access List Add adds people.",
    },
  ],
  props: [{ component: "AccessList", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes through the rights and the buttons that remove." },
    { keys: "Enter, Space, Arrow keys", action: "Open a right and choose." },
  ],
  accessibility:
    "A list, with each select named after whom it is for. A change is said once it is so, a refusal is read at once in its row, and after a removal the focus goes to the next entry.",
} as const satisfies Item;
