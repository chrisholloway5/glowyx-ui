import type { ApprovalActionsOwnProps, ApprovalChainOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const actions: PropDocs<ApprovalActionsOwnProps> = {
  steps: {
    type: 'ApprovalStep[] of { id, title?, need: "all" | "one" | number, due?, people }',
    description:
      'The steps in order. Each person has id, name, src?, role?, state: "waiting" | "yes" | "no" | "back" | "away", at?, note? and standIn?.',
  },
  self: {
    type: "string",
    description: "Who looks at it: the id of a person. Their open step shows the buttons.",
  },
  onDecide: {
    type: '(decision: "yes" | "no" | "back", answer: { reason?: string; note: string; step: ApprovalStep }) => unknown',
    description:
      "Runs with the decision of self. A promise keeps the buttons busy; if it rejects, its message shows.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The text and the buttons." },
  labels: {
    type: "Partial<ApprovalChainLabels>",
    description:
      "The words, for another language: list, step, need, status, since, due, overdue, nobody, allAway, person, standIn, remind, remindWho, reminded, subject and failed.",
  },
  decisionLabels: {
    type: "Partial<DecisionBoxLabels>",
    description: "The words of the box in the open step.",
  },
};

const chain: PropDocs<ApprovalChainOwnProps> = {
  ...actions,
  onRemind: {
    type: "(step: ApprovalStep, personIds: string[]) => unknown",
    description: "Shows Remind at the open step, for those it still waits for, without self.",
  },
  takenBack: {
    type: "ReactNode",
    description: "Why earlier approvals don't count, above the steps.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Side by side once there is 42rem of room, else under each other. From the right in right-to-left text.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of dates and lists." },
  timeZone: { type: "string", description: "Whose day it is, for dates and overdue." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its page says how long ago already.",
  },
};

export default {
  kind: "component",
  id: "approval-chain",
  title: "Approval Chain",
  description: "Who has to agree, in which order, who did, and whose turn it is.",
  category: "data-display",
  keywords: [
    "approval workflow",
    "sign off",
    "approval steps",
    "review chain",
    "authorisation",
    "who approves",
  ],
  imports: ["ApprovalActions", "ApprovalChain"],
  clientUsage: true,
  usage:
    'const steps = [\n  {\n    id: "lead",\n    need: "one" as const,\n    people: [{ id: "ben", name: "Ben", state: "waiting" as const }],\n  },\n];\n\nexport function Order() {\n  return (\n    <>\n      <ApprovalChain steps={steps} self="ben" onDecide={(decision) => console.log(decision)} />\n      <ApprovalActions steps={steps} self="ben" onDecide={(decision) => console.log(decision)} />\n    </>\n  );\n}',
  examples: [
    "approval-chain-basic",
    "approval-chain-yours",
    "approval-chain-with-two",
    "approval-chain-away",
  ],
  exampleTitles: {
    "approval-chain-yours": "Refused, and earlier yes don't count",
    "approval-chain-with-two": "Side by side, with two of three",
    "approval-chain-away": "Overdue, somebody away, and an empty step",
  },
  notes: [
    {
      id: "rules",
      title: "The rules are yours",
      text: "It draws the state you give it. Who may decide, how many are needed and what a refusal does are decided and checked on your server. The first step that hasn't enough yes has its turn; a refusal or a send back ends the steps after it. Somebody who is away still counts with need all: give their state as yes, or leave them out, once another has decided for them.",
    },
    {
      id: "live",
      title: "After a decision",
      text: "Give new steps once your server has the decision. The focus then goes to the step that comes next, if it has not moved elsewhere. ApprovalActions draws the buttons alone, for the foot of a page. It keeps saying what you decided until it is your turn again, and draws nothing for others.",
    },
  ],
  props: [
    { component: "ApprovalChain", rows: chain, inherits: renderNote("div") },
    { component: "ApprovalActions", rows: actions, inherits: renderNote("div") },
  ],
  variants: { axes: { orientation: ["vertical", "horizontal"], size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes to Remind and to the buttons of the open step." },
    { keys: "Enter, Space", action: "Presses the button with the focus." },
    { keys: "Escape", action: "In the reason that is open: closes it without sending." },
  ],
  accessibility:
    "An ordered list. Each step begins with a sentence that says its number, title, how many are needed, where it is and until when. The state of a person and overdue are words, and marks have an icon as well as a colour. A decision is said, and the focus goes to the step that comes next.",
} as const satisfies Item;
