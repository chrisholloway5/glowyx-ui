import type { ExamNavigatorOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ExamNavigatorOwnProps> = {
  items: {
    type: "ExamNavigatorItem[]",
    description:
      "All questions in their order, each { id, status?, flagged?, label?, section? }. The status is “open” or “answered”. Without a label it is the number, from 1.",
  },
  value: {
    type: "string",
    description: "The id of the question on the page, when you keep it yourself.",
  },
  defaultValue: { type: "string", description: "The one at the start. Without it, the first." },
  onValueChange: {
    type: "(value: string) => void",
    description: "Runs when somebody goes to another question.",
  },
  onFlagChange: {
    type: "(id: string, flagged: boolean) => void",
    description: "Shows a button that marks the current question, and runs when it is pressed.",
  },
  linear: {
    type: "boolean",
    default: "false",
    description: "A test without a way back: only the next question can be pressed.",
  },
  layout: {
    type: '"grid" | "row"',
    default: '"grid"',
    description: "Squares in rows, or one row that scrolls and keeps the current one in view.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description: "Says how many are answered, open and marked, and leads to them.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "32 or 40px. Under a finger there are always 44.",
  },
  labels: { type: "Partial<ExamNavigatorLabels>", description: "The words, for another language." },
};

export default {
  kind: "component",
  id: "exam-navigator",
  title: "Exam Navigator",
  description: "All questions of a test as numbers: answered, open, or marked to look at again.",
  category: "navigation",
  keywords: ["quiz", "test", "question palette", "assessment", "flag for review", "e-learning"],
  imports: ["ExamNavigator"],
  usage:
    '<ExamNavigator\n  items={[\n    { id: "a", status: "answered" },\n    { id: "b", flagged: true },\n    { id: "c" },\n  ]}\n/>',
  examples: [
    "exam-navigator-basic",
    "exam-navigator-sections",
    "exam-navigator-linear",
    "exam-navigator-row",
  ],
  exampleTitles: {
    "exam-navigator-sections": "Parts of a test",
    "exam-navigator-linear": "No way back",
    "exam-navigator-row": "One row above the question",
  },
  notes: [
    {
      id: "summary",
      title: "Before handing in",
      text: "The words for open and marked questions are buttons: each press goes to the next one, and round to the start. So nobody has to look for the gap among sixty numbers.",
    },
    {
      id: "linear",
      title: "Tests without a way back",
      text: "With `linear` only the next question can be pressed, so that nobody skips one that can't be reached again. The others are plain numbers, and a line says why. Your server has to refuse late answers all the same.",
    },
  ],
  props: [
    {
      component: "ExamNavigator",
      rows,
      inherits: {
        text: "It takes the props of",
        label: "a nav",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/nav",
      },
    },
  ],
  variants: {
    axes: {
      layout: ["grid", "row"],
      size: ["sm", "md"],
      state: ["open", "answered", "flagged", "current"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves through the questions, the sums and the button to mark." },
    { keys: "Enter or Space", action: "Goes to the question, or to the next open or marked one." },
  ],
  accessibility:
    "A navigation with a list for each part of the test. Every number is read with its state, as in “Question 7, answered, marked”, and the current one has aria-current. An answer is a fill with a line below the number, a mark a folded corner and the current question a thick border, so none is colour alone. The question that “open” or “marked” has led to is said, as the focus stays on them. The arrow keys stay with the question.",
  motion: "The row glides to the current question. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-exam-navigator-size",
      default: "2.5rem",
      description: "How large the place of a number is. Under a finger it is 44px.",
      part: "exam-navigator-question",
    },
    {
      name: "--glowyx-exam-navigator-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.75)",
      description: "The corner of a number's place.",
      part: "exam-navigator-question",
    },
    {
      name: "--glowyx-exam-navigator-gap",
      default: "0.375rem",
      description: "The space between two numbers. Under a finger it is 8px.",
      part: "exam-navigator-list",
    },
  ],
} as const satisfies Item;
