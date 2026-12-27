import type { DecisionBoxOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<DecisionBoxOwnProps> = {
  subject: {
    type: "string",
    description: 'What is decided, such as "the holiday of Ana". It names the buttons.',
  },
  onDecide: {
    type: '(decision: "yes" | "no" | "back", answer: { reason?: string; note: string }) => unknown',
    description:
      "Runs with the decision. A promise keeps the buttons busy; if it rejects, its message shows.",
  },
  decisions: {
    type: '("yes" | "no" | "back")[]',
    default: '["yes", "no", "back"]',
    description: "Which buttons there are.",
  },
  reasonNeeded: {
    type: '("yes" | "no" | "back")[]',
    default: '["no", "back"]',
    description: "Which of them want a reason before they are sent.",
  },
  reasons: {
    type: "{ id: string; label: string }[]",
    description: "Ready reasons, shown as chips where a reason is wanted. One is enough.",
  },
  onHandOver: {
    type: "(personId: string, note: string) => unknown",
    description: 'Gives the matter to somebody else. Shows "Hand over" when people is given too.',
  },
  people: {
    type: "(choose: (personId: string | null) => void) => ReactNode",
    description:
      "Draws a control to choose a person, such as a Select. It calls choose with the id, or null for nobody.",
  },
  disabledReason: {
    type: "ReactNode",
    description: "Why this person can't decide. It is written, and the buttons rest.",
  },
  defaultNote: {
    type: "string",
    default: '""',
    description: "The note at the start. Its field then stands open.",
  },
  layout: {
    type: '"row" | "stack"',
    default: '"row"',
    description: "The buttons side by side, or one under the other.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Buttons of 32, 40 or 44px." },
  disabled: { type: "boolean", default: "false", description: "Takes the buttons out of use." },
  labels: {
    type: "Partial<DecisionBoxLabels>",
    description:
      "The words, for another language: yes, no, back, handOver, action, group, addNote, note, reason, readyReasons, reasonMissing, person, personMissing, send, cancel, decided and failed.",
  },
};

export default {
  kind: "component",
  id: "decision-box",
  title: "Decision Box",
  description: "Approves, refuses or sends back, with a reason where needed, or hands it over.",
  category: "forms",
  keywords: [
    "approve or reject",
    "approval buttons",
    "vote",
    "sign off",
    "send back",
    "delegate a decision",
  ],
  imports: ["DecisionBox"],
  clientUsage: true,
  usage:
    'export function Holiday({ answer }: { answer: (decision: string) => Promise<void> }) {\n  return <DecisionBox subject="the holiday of Ana" onDecide={answer} />;\n}',
  examples: ["decision-box-basic", "decision-box-reason", "decision-box-hand-over"],
  exampleTitles: {
    "decision-box-reason": "Ready reasons, and a server that says no",
    "decision-box-hand-over": "Hand it to somebody else",
  },
  notes: [
    {
      id: "server",
      title: "It asks, your server decides",
      text: "Who may decide, and whether the decision still counts, is checked on your server. Show a refusal by rejecting the promise with words that a person can act on.",
    },
    {
      id: "after",
      title: "After the decision",
      text: "The box says what was done until you take it away, or give it another subject. It then begins anew, and keeps the focus if it had it. It does not undo.",
    },
  ],
  props: [{ component: "DecisionBox", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { layout: ["row", "stack"], size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes through the buttons, then the fields that are open." },
    { keys: "Enter, Space", action: "Presses the button with the focus." },
    { keys: "Arrow keys", action: "Choose among the ready reasons." },
    { keys: "Escape", action: "In the reason that is open: closes it without sending." },
  ],
  accessibility:
    "A group named by the matter. Each button says in its name what it decides on. A wanted reason moves the focus into it, and what was written for it never goes with a yes. A missing one is an error of the field, not a button that does nothing. A decision moves the focus to the sentence that says what was done, and a refusal from the server is read at once.",
} as const satisfies Item;
