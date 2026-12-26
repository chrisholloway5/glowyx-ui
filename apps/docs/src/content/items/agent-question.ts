import type {
  AgentQuestionItemOwnProps,
  AgentQuestionOptionProps,
  AgentQuestionOtherProps,
  AgentQuestionOwnProps,
  AgentQuestionReceiptOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const questionProps: PropDocs<AgentQuestionOwnProps> = {
  onAnswer: {
    type: "(answers: AgentQuestionAnswers) => unknown",
    description:
      "Called with the answers by the name of their question, each as { values, other }. Return a promise, and Send shows that it works. With false or a rejection the question stays open and keeps the answers.",
  },
  onSkip: {
    type: "() => unknown",
    description:
      "Called when somebody would rather not answer. Tell the agent. Without it, or with a required question, there is no Skip.",
  },
  status: {
    type: '"open" | "sending" | "answered" | "skipped"',
    description:
      "Where the question stands, when you keep it yourself. Without it, it closes once it is answered or skipped.",
  },
  value: {
    type: "AgentQuestionAnswers",
    description: "The answers, when you keep them yourself.",
  },
  defaultValue: {
    type: "AgentQuestionAnswers",
    default: "{}",
    description: "The answers to begin with, also those of an old question.",
  },
  onValueChange: {
    type: "(value: AgentQuestionAnswers) => void",
    description: "Called at each change, as for a draft.",
  },
  step: {
    type: "number",
    description: "Which of several questions shows, from 0, when you keep it yourself.",
  },
  defaultStep: { type: "number", default: "0", description: "The question to begin with." },
  onStepChange: {
    type: "(step: number) => void",
    description: "Called when another question shows.",
  },
  variant: {
    type: '"card" | "bar"',
    default: '"card"',
    description:
      "A card in the chat, or a box that takes the place of the prompt and scrolls when it is high.",
  },
  sendOnSelect: {
    type: "boolean",
    default: "false",
    description:
      "Goes on as soon as an option is pressed. Arrow keys only choose, and Send stays for them.",
  },
  error: {
    type: "ReactNode",
    description: "What went wrong while sending, in place of the words in labels.",
  },
  skippedLabel: {
    type: "ReactNode",
    default: '"Skipped"',
    description: "Stands below a skipped question. Say why, if the assistant went on alone.",
  },
  labels: {
    type: "Partial<AgentQuestionLabels>",
    description:
      "The other words: name, appeared, step, position, back, next, send, skip, recommended, other, write, missing, empty, failed and noAnswer.",
  },
};

const itemProps: PropDocs<AgentQuestionItemOwnProps> = {
  name: {
    type: "string",
    description: "Required. What the answers call it. Each question has its own.",
  },
  title: { type: "ReactNode", description: "Required. The question." },
  description: {
    type: "ReactNode",
    description: "What helps to answer it, such as why the assistant asks.",
  },
  multiple: { type: "boolean", default: "false", description: "Lets people choose several." },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether it has to be answered. There is no Skip then.",
  },
};

const optionProps: PropDocs<AgentQuestionOptionProps> = {
  value: {
    type: "string",
    description: "Required. What the answer holds when it is chosen.",
  },
  title: {
    type: "ReactNode",
    description: "Required. What people read, here and in the receipt.",
  },
  description: { type: "ReactNode", description: "What it means to choose it." },
  recommended: {
    type: "boolean",
    default: "false",
    description: "Puts a tag on it. It is never chosen beforehand.",
  },
  preview: {
    type: "ReactNode",
    description: "A small picture, a piece of code or a table below the words, to compare by.",
  },
  className: { type: "string", description: "Classes for its row." },
  style: { type: "CSSProperties", description: "The style of its row." },
};

const otherProps: PropDocs<AgentQuestionOtherProps> = {
  title: {
    type: "ReactNode",
    default: '"Something else"',
    description: "What people read beside the choice.",
  },
  placeholder: {
    type: "string",
    default: '"Write your answer"',
    description: "What stands in the empty field.",
  },
  className: { type: "string", description: "Classes for its row." },
  style: { type: "CSSProperties", description: "The style of its row." },
};

const receiptProps: PropDocs<AgentQuestionReceiptOwnProps> = {
  items: {
    type: "{ question: ReactNode; answer: ReactNode | ReactNode[] }[]",
    description: "Required. The questions with their answers. null is no answer.",
  },
  noAnswerLabel: {
    type: "string",
    default: '"No answer"',
    description: "Stands for an answer that isn't there.",
  },
};

export default {
  kind: "component",
  id: "agent-question",
  title: "Agent Question",
  description:
    "Lets the assistant ask back: a few choices or your own words, then a line with the answer.",
  category: "ai",
  keywords: [
    "clarifying question",
    "ask the user",
    "human in the loop",
    "multiple choice",
    "follow-up question",
    "survey",
  ],
  imports: [
    "AgentQuestion",
    "AgentQuestionActions",
    "AgentQuestionItem",
    "AgentQuestionOption",
    "AgentQuestionOther",
  ],
  usage:
    'export function Ask() {\n  return (\n    <AgentQuestion onAnswer={({ region }) => console.log(region)}>\n      <AgentQuestionItem name="region" title="Where should it run?">\n        <AgentQuestionOption value="fra" title="Frankfurt" recommended />\n        <AgentQuestionOption value="dub" title="Dublin" />\n        <AgentQuestionOther />\n      </AgentQuestionItem>\n      <AgentQuestionActions />\n    </AgentQuestion>\n  );\n}',
  clientUsage: true,
  examples: [
    "agent-question-one-choice",
    "agent-question-several",
    "agent-question-multiple",
    "agent-question-preview",
    "agent-question-in-place-of-the-prompt",
    "agent-question-receipt",
  ],
  exampleTitles: {
    "agent-question-one-choice": "One choice, or your own words",
    "agent-question-several": "Several questions, one at a time",
    "agent-question-multiple": "All that fit",
    "agent-question-preview": "Something to compare by",
    "agent-question-in-place-of-the-prompt": "In place of the prompt",
    "agent-question-receipt": "What was answered",
  },
  notes: [
    {
      id: "answers",
      title: "What the agent gets",
      text: "`onAnswer` has an entry for every question, by its `name`. `values` holds the options that were chosen, and `other` the person's own words, or `null`. A question that was left open has neither.",
      code: '<AgentQuestion\n  onAnswer={async (answers) => {\n    // { region: { values: ["fra"], other: null } }\n    const response = await fetch("/api/answer", {\n      method: "POST",\n      body: JSON.stringify(answers),\n    });\n    return response.ok;\n  }}\n>',
    },
    {
      id: "closing",
      title: "When the assistant goes on alone",
      text: 'A question can wait for hours. If the agent goes on without an answer, set `status="skipped"` and say in `skippedLabel` what it did. The choices go, so nobody answers a question that is no longer asked.',
      code: '<AgentQuestion\n  status={hasGoneOn ? "skipped" : "open"}\n  skippedLabel="No answer for an hour, so it runs in Frankfurt."\n>',
    },
    {
      id: "next",
      title: "When the next question comes",
      text: "Give each question a `key` of its own, such as the id it has from your agent. Without one, React takes the next question for the same one, and it stays closed.",
      code: "<AgentQuestion key={question.id} onAnswer={answer}>",
    },
    {
      id: "history",
      title: "In a chat that is opened again",
      text: 'Draw an old question with AgentQuestionReceipt, from the words you stored. If you still have the options, an AgentQuestion with `status="answered"` and the answers as `defaultValue` looks the same.',
    },
    {
      id: "one-press",
      title: "Sending with one press",
      text: "By default a choice can be corrected until Send. `sendOnSelect` saves that step for small questions, where a wrong press costs nothing. Keep AgentQuestionActions: people with a keyboard and those who write their own answer need Send.",
    },
  ],
  props: [
    { component: "AgentQuestion", rows: questionProps, inherits: partsNote },
    { component: "AgentQuestionItem", rows: itemProps },
    { component: "AgentQuestionOption", rows: optionProps },
    { component: "AgentQuestionOther", rows: otherProps },
    { component: "AgentQuestionReceipt", rows: receiptProps },
    {
      component: "AgentQuestionActions",
      rows: { render: renderRow, className: classNameRow },
    },
  ],
  variants: {
    axes: {
      variant: ["card", "bar"],
      status: ["open", "sending", "answered", "skipped"],
      multiple: [false, true],
    },
    except: [
      {
        when: { variant: ["bar"], status: ["answered", "skipped"] },
        why: "A receipt stands in the chat and has no frame, so both variants leave the same one.",
      },
      {
        when: { status: ["skipped"], multiple: [true] },
        why: "Without an answer it makes no difference how many there could have been.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the choices, the text field and the buttons." },
    {
      keys: "Arrow keys",
      action: "Choose another option, where one can be chosen. Nothing is sent.",
    },
    { keys: "Space", action: "Chooses an option, or ticks one of several." },
    {
      keys: "Enter",
      action:
        "In the text field: goes on to the next question, or sends. With another option chosen, it chooses the words first.",
    },
    { keys: "Shift + Enter", action: "In the text field: makes a new line." },
  ],
  accessibility:
    "When it appears, a screen reader says that the assistant has a question, and the focus stays where it is. Each question is a radio group or a group of checkboxes, named by its title, with its place among several before it. Next and Back move the focus to the title of the question that shows. An error belongs to its question, and the focus goes to the first choice. When it closes while the focus is in it, the receipt has the focus and is read.",
  motion: "Rows change their colour over 150 ms, and a ring turns on Send while it works.",
  size: {
    limit: 5200,
    why: "The steps, the checks, sending and the receipt belong to one form.",
  },
  variables: [
    {
      name: "--glowyx-agent-question-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-agent-question-pad",
      default: "1rem",
      description: "The space inside the frame.",
    },
  ],
} as const satisfies Item;
