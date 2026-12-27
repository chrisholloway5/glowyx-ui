import type { AccessGateOwnProps, AccessProviderProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const gateProps: PropDocs<AccessGateOwnProps> = {
  can: {
    type: "string | string[]",
    description: 'What is asked for, such as "invoice.delete".',
  },
  on: {
    type: "unknown",
    description: "The thing it is about. Its id tells it from others, with its kind or type.",
  },
  need: {
    type: '"all" | "one"',
    default: '"all"',
    description: "Whether all of can are needed, or one is enough.",
  },
  refused: {
    type: '"hide" | "disable" | "replace"',
    default: '"hide"',
    description:
      "What becomes of the part when the answer is no, or the check fails. disable wants one element as its child, which passes its props on: around several the reason stands in their place.",
  },
  fallback: { type: "ReactNode", description: 'In place of the words with refused="replace".' },
  pending: {
    type: "ReactNode",
    description: "While the answer is on its way. Default a skeleton.",
  },
  onAsk: {
    type: "(can) => unknown",
    description: 'Shows "Ask for access" with refused="replace".',
  },
  labels: {
    type: "Partial<AccessGateLabels>",
    description:
      "The words, for another language: refused, failed, retry, ask, asked, askFailed and loading.",
  },
  children: { type: "ReactNode", description: "The part." },
};

const providerProps: PropDocs<AccessProviderProps> = {
  check: {
    type: "(can: string, on?: unknown) => boolean | string | Promise<boolean | string>",
    description: "Answers. A text is the reason for no. Answers are kept.",
  },
  version: {
    type: "string | number",
    description:
      "Asks everything again when it changes, such as the id of who is signed in. Until the answers are there the parts wait, and lose what was entered in them.",
  },
  getKey: {
    type: "(on: unknown) => string",
    description: "What tells one thing from another. Default its id, with its kind or type.",
  },
  children: { type: "ReactNode", description: "The page." },
};

export default {
  kind: "component",
  id: "access-gate",
  title: "Access Gate",
  description: "Shows, greys out or replaces a part by what somebody may do, and says why.",
  category: "feedback",
  keywords: [
    "permission guard",
    "can I component",
    "role based access",
    "hide by permission",
    "authorization",
  ],
  imports: ["AccessGate", "AccessProvider"],
  usage:
    'export function Actions() {\n  return (\n    <AccessProvider check={(can) => can === "invoice.see"}>\n      <AccessGate can="invoice.delete">\n        <button type="button">Delete</button>\n      </AccessGate>\n    </AccessProvider>\n  );\n}',
  clientUsage: true,
  examples: ["access-gate-basic", "access-gate-grey", "access-gate-instead"],
  exampleTitles: {
    "access-gate-grey": "Greyed, with the reason, once the answer is there",
    "access-gate-instead": "Something else, with a way to ask",
  },
  notes: [
    {
      id: "security",
      title: "It protects nothing",
      text: "A hidden part is still in your app's code and data. Leave out on the server what somebody mustn't get, and refuse there what they mustn't do.",
    },
    {
      id: "kept",
      title: "Answers are kept",
      text: "Each question is asked once. Change version on the provider when rights change, and when somebody else signs in.",
    },
    {
      id: "fields",
      title: "A greyed field is still sent",
      text: "It is out of use for people, but its form posts its value. Leave out on the server what somebody may not change.",
    },
    {
      id: "hook",
      title: "For what a gate can't draw",
      text: 'useAccess("invoice.delete", invoice) gives allowed, pending, failed and reason, for a menu or a shortcut key.',
    },
  ],
  props: [
    { component: "AccessGate", rows: gateProps, inherits: renderNote("span") },
    { component: "AccessProvider", rows: providerProps },
  ],
  variants: { axes: { refused: ["disable", "replace"] } },
  keyboard: [
    { keys: "Tab", action: "Reaches a greyed control, so that its reason can be found." },
    { keys: "Enter, Space, Arrow keys", action: "Do nothing on a greyed control." },
    { keys: "Letters", action: "Change nothing in a greyed field." },
  ],
  accessibility:
    "A greyed control says that it is off and why. A hidden part leaves nothing behind. When a part goes while it has the focus, the focus moves to what follows, and after trying again to the part.",
} as const satisfies Item;
