import type {
  ToolApprovalDetailOwnProps,
  ToolApprovalOwnProps,
  ToolApprovalReceiptOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ToolApprovalOwnProps> = {
  status: {
    type: '"waiting" | "allowed" | "denied" | "expired"',
    description:
      "Where the request stands. Left out, the component keeps it. Given, it is yours, and the buttons stay locked after a press until it changes.",
  },
  risk: {
    type: '"low" | "medium" | "high"',
    default: '"low"',
    description:
      "How much can go wrong. It is written under the title and sets the colour. high offers only the first of scopes.",
  },
  reversible: {
    type: "boolean",
    description:
      "Whether it can be undone, which is written beside the risk. Left out, nothing is said.",
  },
  onAllow: {
    type: "(answer: { scope: string | undefined; values: Record<string, string> }) => unknown",
    description:
      "Runs when it is allowed. values has only what people corrected. A promise keeps the button busy; if it rejects, its message shows and people can answer again.",
  },
  onDeny: {
    type: "(answer: { reason: string | undefined }) => unknown",
    description: "Runs when it is denied. It may return a promise too.",
  },
  scopes: {
    type: "{ value: string; label: string; description?: string }[]",
    description:
      "How far a yes can go, the narrowest first and the widest last. label is what the button says, description what it covers.",
  },
  defaultScope: {
    type: "string",
    description:
      "The scope chosen at first. The last and widest one isn't taken. Default: the first.",
  },
  confirmText: {
    type: "string",
    description:
      "A word that has to be typed before Allow works, such as the name of what is deleted.",
  },
  denyWithReason: {
    type: "boolean",
    default: "false",
    description: "Deny first asks what to do instead. The answer may stay empty.",
  },
  expiresAt: {
    type: "string | number | Date | null",
    description: "When it is too late to answer. Shows what is left.",
  },
  onExpire: {
    type: "() => void",
    description: "Runs once when that moment has passed without an answer.",
  },
  onExtend: {
    type: "() => void",
    description:
      "Shows a button that asks for more time. Pass a later expiresAt, or null for no limit.",
  },
  onAskAgain: {
    type: "() => void",
    description: "Shows a button in the receipt of an expired request.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The room, the text and the buttons.",
  },
  labels: {
    type: "Partial<ToolApprovalLabels>",
    description:
      "The words, for another language: risk, details, needed, timeLeft, moreTime, allow, deny, scopes, confirm, confirmMissing, reason, back, changed, updated, suggested, corrected, failed, settled, you, corrections, showDetails, hideDetails and askAgain.",
  },
};

const detail: PropDocs<ToolApprovalDetailOwnProps> = {
  label: { type: "string", description: 'What it is: "To", "Subject", "Folder".' },
  value: {
    type: "ReactNode",
    description: "What will be used. In a text, characters that can't be seen are drawn as marks.",
  },
  changed: {
    type: "boolean",
    default: "false",
    description: "Marks it as different from what was asked before.",
  },
  name: { type: "string", description: "The key under which a correction comes back in values." },
  editable: {
    type: "boolean",
    default: "false",
    description: "Lets people correct the value first. Needs a name, and a value that is text.",
  },
  multiline: {
    type: "boolean",
    default: "false",
    description: "A field of several lines for that.",
  },
};

const receipt: PropDocs<ToolApprovalReceiptOwnProps> = {
  by: {
    type: "string",
    description: 'Who decided. Default: "you" for an answer given here, else nobody is named.',
  },
  at: {
    type: "string | number | Date",
    description: "When. Default: the time of an answer given here.",
  },
  corrected: {
    type: "string[]",
    description: "The labels of the corrected rows, for a receipt from your records.",
  },
  children: {
    type: "ReactNode",
    description:
      "Goes on after who and when. Default: the chosen scope, unless it is the narrowest, or the reason.",
  },
};

export default {
  kind: "component",
  id: "tool-approval",
  title: "Tool Approval",
  description:
    "Asks a person before the assistant does something, and shows exactly what it will do.",
  category: "ai",
  keywords: [
    "human in the loop",
    "permission prompt",
    "confirm tool call",
    "allow or deny",
    "agent approval",
    "consent",
    "command approval",
    "guardrail",
  ],
  imports: [
    "ToolApproval",
    "ToolApprovalActions",
    "ToolApprovalDetail",
    "ToolApprovalDetails",
    "ToolApprovalReceipt",
    "ToolApprovalTitle",
  ],
  clientUsage: true,
  usage:
    'export function SendEmail({ answer }: { answer: (allowed: boolean) => Promise<void> }) {\n  return (\n    <ToolApproval risk="medium" onAllow={() => answer(true)} onDeny={() => answer(false)}>\n      <ToolApprovalTitle>Send an email</ToolApprovalTitle>\n      <ToolApprovalReceipt />\n      <ToolApprovalDetails>\n        <ToolApprovalDetail label="To" value="orders@example.com" />\n      </ToolApprovalDetails>\n      <ToolApprovalActions />\n    </ToolApproval>\n  );\n}',
  examples: [
    "tool-approval-basic",
    "tool-approval-command",
    "tool-approval-high-risk",
    "tool-approval-deny-with-reason",
    "tool-approval-several",
    "tool-approval-edit-first",
  ],
  exampleTitles: {
    "tool-approval-command": "A command, and how far a yes goes",
    "tool-approval-high-risk": "A word to type first",
    "tool-approval-deny-with-reason": "Say what to do instead",
    "tool-approval-several": "Several at once",
    "tool-approval-edit-first": "Correct it, then allow it",
  },
  notes: [
    {
      id: "enforce",
      title: "It asks, your server decides",
      text: "This is the question, not the lock. Run the tool only after your server has the answer, and check the answer there against the request it belongs to. Send the values you are about to use, not a summary of them.",
    },
    {
      id: "details",
      title: "Show what will really happen",
      text: "Give a command as plain text and it is drawn whole: long lines wrap, a long text scrolls, and nothing is shortened. Characters that are invisible or turn the direction of the line are drawn by their number, such as U+202E. Only text that you pass as a `value` or as plain children is treated so; content of your own, such as a diff, is drawn as it is.",
    },
    {
      id: "scopes",
      title: "Scopes",
      text: 'List them from the narrowest to the widest. The widest is never chosen at first, also when `defaultScope` names it. With `risk="high"` only the first is offered, so let that one be for this time only.',
    },
    {
      id: "changes",
      title: "When the request changes",
      text: "If the title, the details or the risk change while it waits, the buttons rest for 800 milliseconds and a typed word is cleared, so nobody allows what they haven't seen. That also holds while an input is still streaming in. Don't put a clock into the details: each second would be a change. For another request altogether, change the `key`: that one begins without the typed words, the corrections and the answer of the last one.",
    },
    {
      id: "corrections",
      title: "Corrections",
      text: "`values` has only the rows that differ from what was asked, by their `name`: `{ ...input, ...values }` is what to run. If the assistant changes a value that somebody has corrected already, the correction stays and the new value is written below it. What the field shows is what you get.",
    },
    {
      id: "receipt",
      title: "The receipt",
      text: "Keep a ToolApprovalReceipt under the title. It draws nothing while the request waits, and afterwards it says who decided what and when, and opens the details again. For an old conversation set `status` on the root, and `by` and `at` on the receipt.",
    },
  ],
  props: [
    { component: "ToolApproval", rows: root, inherits: renderNote("div") },
    { component: "ToolApprovalDetail", rows: detail, inherits: renderNote("div") },
    { component: "ToolApprovalReceipt", rows: receipt, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      risk: ["low", "medium", "high"],
      status: ["waiting", "allowed", "denied", "expired"],
      size: ["md", "sm"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to Deny, then to Allow and to the arrow that opens the scopes." },
    {
      keys: "Enter, Space",
      action: "Presses the button with the focus. No single letter answers.",
    },
    { keys: "Escape", action: "In the field for the reason: goes back without denying." },
    { keys: "Arrow keys", action: "Scroll the details once they have the focus and don't fit." },
  ],
  accessibility:
    "A group named by its title and described by its risk, which is written and not only coloured. When it appears a screen reader hears that an approval is needed, and the focus stays where it is, so that a space meant for a sentence answers nothing. Deny comes first and both are full buttons. An answer moves the focus to the receipt, if it was on a button. What is left of a time limit is written, and read once in the last minute. If you set expiresAt, set onExtend too: people need a way to get more time, as WCAG 2.2.1 asks.",
  motion: "Nothing moves but the arrow of the receipt, which keeps still with reduced motion.",
  size: {
    limit: 6800,
    why: "Scopes, a typed word, a reason, a deadline, corrections, the lock after a change and the receipt share the state of one answer.",
  },
  variables: [
    {
      name: "--glowyx-tool-approval-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-tool-approval-pad",
      default: "1rem",
      description: "The space inside the frame.",
    },
    {
      name: "--glowyx-tool-approval-list-height",
      default: "20rem",
      description: "The most height of a command or of a file before it scrolls.",
      part: "tool-approval-details",
    },
  ],
} as const satisfies Item;
