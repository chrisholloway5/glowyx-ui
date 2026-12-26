import type { AnswerFeedbackOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<AnswerFeedbackOwnProps> = {
  rating: {
    type: '"up" | "down" | null',
    required: true,
    description:
      "Which thumb is pressed. When it changes, the form opens, and with null it closes.",
  },
  reasons: {
    type: "AnswerFeedbackReason[] | { up?: AnswerFeedbackReason[]; down?: AnswerFeedbackReason[] }",
    description:
      "What to choose from: texts, or { value, label }. With only down in it, nothing is asked after a thumb up.",
  },
  onSubmit: {
    type: "(answer: AnswerFeedbackAnswer) => void | Promise<FormResult | void>",
    required: true,
    description:
      "Runs with { rating, reasons, note }. When its promise fails, or gives { ok: false, message }, that is said and everything stays.",
  },
  open: { type: "boolean", description: "Whether it is open, when you decide that." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at the start, whatever the rating is.",
  },
  onOpenChange: {
    type: "(open: boolean, details: AnswerFeedbackOpenDetails) => void",
    description:
      "Runs when it opens or closes. The reason is “rating”, “sent”, “close-press”, “escape-key” or “outside-press”.",
  },
  layout: {
    type: '"inline" | "popover"',
    default: '"inline"',
    description: "Below the answer, or in a popover for a narrow panel.",
  },
  anchor: {
    type: "RefObject<Element | null>",
    description: "What the popover stands at. Without it, the thumb that opened it.",
  },
  note: { type: "boolean", default: "true", description: "Shows the text box." },
  maxLength: {
    type: "number",
    default: "1000",
    description: "The most that can be written. What is left is shown near the end only.",
  },
  disclosure: { type: "ReactNode", description: "Says what is sent along, such as the chat." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text and the reasons.",
  },
  labels: {
    type: "Partial<AnswerFeedbackLabels>",
    description: "The words, for another language.",
  },
};

export default {
  kind: "component",
  id: "answer-feedback",
  title: "Answer Feedback",
  description: "Asks what was wrong, or right, with an answer: a few reasons and a note.",
  category: "ai",
  keywords: ["thumbs down", "rating", "report answer", "chat", "assistant", "survey"],
  imports: ["AnswerFeedback"],
  usage:
    '<AnswerFeedback\n  rating="down"\n  defaultOpen\n  reasons={["Not correct", "Too long", "Out of date"]}\n  onSubmit={(answer) => console.log(answer)}\n/>',
  clientUsage: true,
  examples: ["answer-feedback-basic", "answer-feedback-after-up", "answer-feedback-popover"],
  exampleTitles: {
    "answer-feedback-after-up": "What was good",
    "answer-feedback-popover": "In a narrow panel",
  },
  notes: [
    {
      id: "rating",
      title: "The thumb counts without it",
      text: "Save the rating as soon as a thumb is pressed, in `onValueChange` of Message Action Rating. This form only adds to it: closing it calls nothing, and a rating that was there when the page loaded doesn't open it.",
    },
    {
      id: "reasons",
      title: "Good reasons",
      text: "Three to five short ones are enough. One press doesn't send, because people often want two. Say with `disclosure` whether the chat is sent along.",
    },
  ],
  props: [
    {
      component: "AnswerFeedback",
      rows,
      inherits: {
        text: "It takes the props of",
        label: "a form",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form",
      },
    },
  ],
  variants: {
    axes: {
      rating: ["down", "up"],
      size: ["sm", "md"],
      state: ["default", "sending", "error", "sent"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves through the cross, the reasons, the text box and Send." },
    { keys: "Space", action: "Chooses a reason, or takes it back." },
    { keys: "Ctrl + Enter or ⌘ + Enter", action: "Sends from the text box." },
    { keys: "Escape", action: "Closes it and goes back to the thumb." },
  ],
  accessibility:
    "A form with its title as the name, and the reasons as a group of checkboxes. After the press of a thumb the focus goes to the title; somebody who is writing elsewhere is left there. The thanks are read once, and the focus goes back to the thumb when they go.",
  motion: "It opens and closes in height. With reduced motion it is there at once.",
} as const satisfies Item;
