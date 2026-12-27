import type { AuditEntryData, AuditEntryOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AuditEntryOwnProps> = {
  entry: { type: "AuditEntryData", description: "Required. One line of a log." },
  href: { type: "string", description: "Where this very entry is, for a link to it." },
  previous: {
    type: "(() => void) | string",
    description: "To the entry before: a function to call, or an address.",
  },
  next: { type: "(() => void) | string", description: "To the entry after." },
  variant: {
    type: '"full" | "compact"',
    default: '"full"',
    description: "Compact leaves out from where, by which app and the raw record.",
  },
  headingLevel: { type: "1 | 2 | 3 | 4 | 5 | 6", default: "3", description: "Of the action." },
  locale: { type: "Intl.LocalesArgument", description: "The language of the time." },
  timeZone: {
    type: "string",
    default: '"UTC"',
    description: "The zone of the time, whose name stands beside it.",
  },
  labels: { type: "Partial<AuditEntryLabels>", description: "Its words, for another language." },
};

const dataRows: PropDocs<AuditEntryData> = {
  id: { type: "string", description: "Required. Another id is another entry." },
  at: { type: "string | number | Date", description: "Required. When it happened." },
  action: { type: "string", description: "Required. What happened. It is the heading." },
  actor: {
    type: '{ name: string; detail?: string; onBehalfOf?: string; kind?: "person" | "app" | "system" }',
    description: "Required. Who did it, and for whom.",
  },
  subject: {
    type: "{ label: string; href?: string }",
    description: "What it was done to. An address that could run a script stays text.",
  },
  place: { type: "{ address?: string; town?: string }", description: "Where from." },
  client: { type: "string", description: "By which app." },
  changes: {
    type: "{ label: string; before?: ReactNode; after?: ReactNode; hidden?: boolean }[]",
    description:
      "The values before and after. With `hidden` neither is drawn, but both still reach the browser if you pass them.",
  },
  raw: {
    type: "unknown",
    description:
      "The record as it came, or its JSON, to read and copy. Without the values of hidden changes.",
  },
  result: { type: '"done" | "refused"', default: '"done"', description: "How it ended." },
};

export default {
  kind: "component",
  id: "audit-entry",
  title: "Audit Entry",
  description: "One line of a log in full: who, when, from where, and the values before and after.",
  category: "data-display",
  keywords: [
    "audit log",
    "change record",
    "activity detail",
    "history entry",
    "compliance",
    "before and after",
  ],
  imports: ["AuditEntry"],
  usage:
    '<AuditEntry\n  entry={{\n    id: "8f21",\n    at: "2026-12-24T10:40:12Z",\n    action: "Changed the price",\n    actor: { name: "Ana Silva" },\n  }}\n/>',
  examples: ["audit-entry-basic", "audit-entry-proof", "audit-entry-small"],
  exampleTitles: {
    "audit-entry-proof": "From one entry to the next",
    "audit-entry-small": "Compact",
  },
  notes: [
    {
      id: "secrets",
      title: "Secrets",
      text: "With `hidden: true` neither value of a change is drawn, and where the same text or number stands in `raw`, it is covered there too, in the tree and in what is copied. A secret in another form isn't found. And what a server passes to a component travels to the browser with the page, drawn or not. So leave `before` and `after` out, and take the secret out of `raw`, before you pass the entry.",
    },
    {
      id: "not-a-feed",
      title: "One entry",
      text: "For a list of what happened use ActivityFeed, and open one of its entries in this. Your app loads the entry, and the one before and after it.",
    },
  ],
  props: [
    {
      component: "AuditEntry",
      rows: { ...ownProps, render: renderRow },
      inherits: renderNote("div"),
    },
    { component: "AuditEntryData", rows: dataRows },
  ],
  variants: {
    axes: { variant: ["full", "compact"], result: ["done", "refused"] },
  },
  keyboard: [
    { keys: "Tab", action: "To the links and buttons of the entry." },
    { keys: "Enter or Space", action: "Copies, opens the raw record or goes on." },
    {
      keys: "Alt + Left / Right",
      action:
        "The entry before and after, while the focus is in this one. The two change places from right to left. At the first and the last nothing happens, and the page stays.",
    },
  ],
  accessibility:
    "An article named by the action. The facts are a description list and the changes a table with the headers Before and After. Refused is a word with a sign. After a step to another entry its action and time are said once. A focus in what the next entry doesn't have goes to the step buttons.",
  motion: "Only the raw record unfolds, at once with reduced motion.",
} as const satisfies Item;
