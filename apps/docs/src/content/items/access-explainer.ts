import type { AccessExplainerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AccessExplainerOwnProps> = {
  person: {
    type: "{ id: string; name: string; src?: string }",
    description: "Whom it is about.",
  },
  thing: {
    type: "{ id?: string; name: string; kind?: string; href?: string }",
    description:
      "What it is about. For a thing the reader mustn't know, pass words such as \"a folder you can't see\", and an id, so that a second one isn't taken for the first. kind is a word such as folder.",
  },
  right: { type: "string", description: 'The right as it reads in a sentence: "open", "delete".' },
  result: {
    type: '"allowed" | "own" | "denied" | "unknown"',
    description: "The answer. unknown is said as such, not as denied.",
  },
  steps: {
    type: "{ id, text, source, effect, decides?, until? }[]",
    default: "[]",
    description:
      'What was looked at, in order. Steps with effect "none" wait in a disclosure; of several that decide, the first counts, and none while the result is unknown.',
  },
  onAsk: {
    type: "() => unknown",
    description: "Shows a button unless the answer is allowed. A promise keeps it busy.",
  },
  status: {
    type: '"ready" | "loading" | "error"',
    default: '"ready"',
    description: "Whether the answer has come.",
  },
  onRetry: { type: "() => void", description: "Shows a button under the error." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The size of the text." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of days. Default: that of DateSettingsProvider.",
  },
  timeZone: {
    type: "string",
    description: "Whose day it is. Default: that of DateSettingsProvider.",
  },
  now: { type: "InstantLike", description: "The time on the server, for what has ended." },
  labels: {
    type: "Partial<AccessExplainerLabels>",
    description:
      "The words, for another language: allowed, own, denied, unknown, why, decides, allows, denies, noEffect, source, until, ended, more, ask, asked, askFailed, loading, error and retry.",
  },
};

export default {
  kind: "component",
  id: "access-explainer",
  title: "Access Explainer",
  description: "Says why somebody can or can't open a thing, and what decides it.",
  category: "data-display",
  keywords: [
    "why can't I see this",
    "permission explanation",
    "effective access",
    "access check",
    "policy trace",
  ],
  imports: ["AccessExplainer"],
  usage:
    'export function Why() {\n  return (\n    <AccessExplainer\n      person={{ id: "1", name: "Mara Lund" }}\n      thing={{ name: "Payroll" }}\n      right="open"\n      result="denied"\n    />\n  );\n}',
  examples: ["access-explainer-basic", "access-explainer-denied", "access-explainer-ask"],
  exampleTitles: {
    "access-explainer-denied": "What refuses, and what else was looked at",
    "access-explainer-ask": "A thing one mustn't know, and a way to ask",
  },
  notes: [
    {
      id: "server",
      title: "It works nothing out",
      text: "Your server says the result and the steps, and has to refuse what a person may not do. Don't send the name of a thing the reader mustn't know.",
    },
  ],
  props: [{ component: "AccessExplainer", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { result: ["denied", "allowed", "own", "unknown"], size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes to the links, the disclosure and the button." },
    { keys: "Enter, Space", action: "Opens the other steps, or asks for access." },
  ],
  accessibility:
    "The answer is a heading. The steps are an ordered list; the one that decides says so in words, and each says whether it allows, refuses or changes nothing, and what kind of source it has.",
} as const satisfies Item;
