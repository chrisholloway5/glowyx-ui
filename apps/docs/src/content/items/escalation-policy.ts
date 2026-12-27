import type { EscalationPolicyLabels, EscalationPolicyOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows0: PropDocs<EscalationPolicyOwnProps> = {
  steps: {
    type: "EscalationStep[]",
    description:
      "Each with id, after (minutes from the fault), targets and ways. Shown in the order of the minutes. Required.",
  },
  repeat: { type: "number", description: "How many times it starts again from the first step." },
  onStepsChange: { type: "(steps) => void", description: "Lets the steps be changed." },
  active: { type: "{ step, since, answeredBy? }", description: "The step that is running." },
  targetPicker: {
    type: "({ value, onValueChange }) => ReactNode",
    description: "Your own field to choose who, in place of taking out.",
  },
  onTest: { type: "(step) => unknown", description: "Shows a button that sends a step to you." },
  readOnly: { type: "boolean", description: "Shows it without any change." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space and the letters." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of numbers and times.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for its HTML. After that the reader’s clock counts.",
  },
  labels: {
    type: "Partial<EscalationPolicyLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows1: PropDocs<EscalationPolicyLabels> = {
  list: { type: "string", default: "Escalation steps", description: "Names the list." },
  after: {
    type: "(minutes, text) => string",
    default: "At once, After 10 min",
    description: "When a step starts.",
  },
  way: {
    type: "(way) => string",
    default: "call, text, mail, push to",
    description: "How somebody is told.",
  },
  rota: {
    type: "(name, now) => string",
    default: "Night desk (now Ana)",
    description: "A rota and who it is.",
  },
  fault: {
    type: "(fault) => string",
    default: "Nobody is told",
    description: "What is wrong with a step.",
  },
  now: { type: "string", default: "Now", description: "On the running step." },
  next: { type: "(text) => string", default: "Next in 6 min", description: "Until the next step." },
  repeats: {
    type: "(times, text) => string",
    default: "Then again from the start, up to 3 times",
    description: "Under the list.",
  },
  answered: { type: "(name) => string", default: "Ben answered", description: "When it stopped." },
  edit: { type: "(number) => string", default: "Edit step 1", description: "The button." },
  done: { type: "string", default: "Done", description: "Closes the fields." },
  add: { type: "string", default: "Add a step", description: "The button." },
  remove: { type: "string", default: "Remove step", description: "The button." },
  minutes: { type: "string", default: "Minutes after the fault", description: "Names the field." },
  fewer: { type: "string", default: "Fewer", description: "Names the minus button beside it." },
  more: { type: "string", default: "More", description: "Names the plus button beside it." },
  how: { type: "string", default: "How", description: "Names the ways of telling." },
  tested: {
    type: "string",
    default: "The test is on its way to you",
    description: "Stands at the step after a test.",
  },
  who: { type: "string", default: "Who", description: "Over the targets." },
  takeOut: { type: "(name) => string", default: "Take out Ana", description: "Removes a target." },
  test: { type: "string", default: "Test on me", description: "The button." },
  failed: {
    type: "string",
    default: "That didn’t work. Try again.",
    description: "When onTest fails.",
  },
};

export default {
  kind: "component",
  id: "escalation-policy",
  title: "Escalation Policy",
  description: "Who is told after how many minutes when nobody answers, and where it stands now.",
  category: "data-display",
  keywords: ["escalation", "on call steps", "incident routing", "paging", "who gets called"],
  imports: ["EscalationPolicy"],
  usage:
    'export function Policy() {\n  return (\n    <EscalationPolicy\n      steps={[{ id: "1", after: 0, targets: [{ kind: "person", id: "a", name: "Ana" }], ways: ["push"] }]}\n    />\n  );\n}',
  examples: ["escalation-policy-basic", "escalation-policy-active", "escalation-policy-editing"],
  exampleTitles: {
    "escalation-policy-basic": "The steps",
    "escalation-policy-active": "While it runs",
    "escalation-policy-editing": "Changing it",
  },
  props: [
    { component: "EscalationPolicy", rows: rows0, inherits: renderNote("div") },
    { component: "labels", rows: rows1 },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Moves through the buttons and fields." },
    { keys: "Space", action: "Ticks a way of telling." },
  ],
  accessibility:
    "An ordered list of sentences; the running step is the current one and says Now. After a step is changed, moved or removed, the focus stays where the work goes on.",
} as const satisfies Item;
