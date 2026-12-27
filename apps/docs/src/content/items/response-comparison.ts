import type {
  ResponseComparisonChoiceOwnProps,
  ResponseComparisonItemOwnProps,
  ResponseComparisonOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ResponseComparisonOwnProps> = {
  value: {
    type: "string | null",
    description: 'What is chosen: the value of an answer, "same", "neither", or null for nothing.',
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "What is chosen at first, when the component holds the choice itself.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with what was chosen. details.cancel() refuses it.",
  },
  blind: {
    type: "boolean",
    default: "false",
    description:
      "Calls the answers A and B until there is a choice. Names, marks and figures aren't in the page until then.",
  },
  syncScroll: {
    type: "boolean",
    default: "false",
    description: "Scrolls the columns together, each by its share, as their lengths differ.",
  },
  layout: {
    type: '"columns" | "tabs" | "auto"',
    default: '"auto"',
    description: "auto has tabs where the columns would be under 20rem wide.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text, the buttons and the room around them.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Keeps the choice as it is, such as once your app has saved it.",
  },
  collapseAfterChoice: {
    type: "boolean",
    default: "false",
    description: "Leaves only the chosen answer in sight, with a button that shows the others.",
  },
  choice: {
    type: "ReactNode",
    default: "<ResponseComparisonChoice />",
    description: "The question at the foot. null has none, for answers that are only to be read.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading that each answer has.",
  },
  labels: {
    type: "Partial<ResponseComparisonLabels>",
    description:
      "Your own words: answers, answer, question, choose, same, neither, waiting, ready, revealed, chosen and showAll. Those you leave out stay in English.",
  },
  statusLabels: {
    type: "Partial<Record<RunStatus, string>>",
    description: "Your own words for the states of an answer.",
  },
};

const item: PropDocs<ResponseComparisonItemOwnProps> = {
  value: {
    type: "string",
    description: "Required. What onValueChange says when this answer is chosen.",
  },
  label: {
    type: "string",
    description: "Required. Whose answer it is, such as the name of the model.",
  },
  mark: { type: "ReactNode", description: "Stands before the name, as a rule a ModelMark." },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    default: '"done"',
    description: "Where the answer is. Choosing waits for all, and a failed one can't be chosen.",
  },
  meta: {
    type: "ReactNode",
    description: "Figures at the end of the header, such as the time and the tokens.",
  },
};

const choice: PropDocs<ResponseComparisonChoiceOwnProps> = {
  options: {
    type: "readonly { value: string; label: string; disabled?: boolean }[]",
    description:
      'What can be chosen. Without it: one for each answer, then "same" and "neither". The value of an answer marks that answer.',
  },
};

export default {
  kind: "component",
  id: "response-comparison",
  title: "Response Comparison",
  description:
    "Two or more answers to one prompt side by side, to read together and choose the better.",
  category: "ai",
  keywords: ["compare models", "side by side", "arena", "a/b test", "preference", "vote", "blind"],
  imports: ["ResponseComparison", "ResponseComparisonItem"],
  usage:
    '<ResponseComparison onValueChange={(value) => console.log(value)}>\n  <ResponseComparisonItem value="nova-3" label="Nova 3">\n    Water them deeply every few days.\n  </ResponseComparisonItem>\n  <ResponseComparisonItem value="atlas-mini" label="Atlas Mini">\n    Every day in summer.\n  </ResponseComparisonItem>\n</ResponseComparison>',
  clientUsage: true,
  examples: [
    "response-comparison-two",
    "response-comparison-blind",
    "response-comparison-three-models",
    "response-comparison-on-a-phone",
  ],
  exampleTitles: {
    "response-comparison-two": "Which answer is better",
    "response-comparison-blind": "Names after the choice",
    "response-comparison-three-models": "Three models that scroll together",
    "response-comparison-on-a-phone": "Tabs on a phone",
  },
  notes: [
    {
      id: "waiting",
      title: "While answers are coming",
      text: "Give each answer its `status`. Nothing can be chosen until all have finished or failed, because the quicker one would win otherwise. The reason stands beside the question. A failed answer can't be chosen, and the other doesn't win by itself.",
    },
    {
      id: "blind",
      title: "A blind comparison",
      text: "With `blind` the names, marks, figures and values aren't in the page before the choice, so nobody finds them in the browser's tools either. Which answer stands first is up to your app: mix them before you render, and keep that order. A name inside an answer, such as the author of a Message, is yours to leave out.",
      code: "<ResponseComparison blind onValueChange={save}>\n  {mixed.map((answer) => (\n    <ResponseComparisonItem key={answer.id} value={answer.id} label={answer.model}>\n      {answer.text}\n    </ResponseComparisonItem>\n  ))}\n</ResponseComparison>",
    },
    {
      id: "height",
      title: "How high it gets",
      text: "It is at most 40rem high, and never more than most of the window, so that the question stays in sight and each answer scrolls by itself. Another `max-h-*` in `className` changes that, and `max-h-none` lets the page scroll instead.",
    },
    {
      id: "own-choice",
      title: "A question of your own",
      text: "Pass `choice` with your own `options`, or `null` for none. The words of the question and of the standard buttons are in `labels`.",
      code: '<ResponseComparison\n  labels={{ question: () => "Which one would you send?" }}\n  choice={\n    <ResponseComparisonChoice\n      options={[\n        { value: "nova-3", label: "The left one" },\n        { value: "atlas-mini", label: "The right one" },\n      ]}\n    />\n  }\n>\n  {answers}\n</ResponseComparison>',
    },
  ],
  props: [
    { component: "ResponseComparison", rows: root },
    { component: "ResponseComparisonItem", rows: item },
    { component: "ResponseComparisonChoice", rows: choice },
  ],
  variants: {
    axes: {
      layout: ["columns", "tabs"],
      size: ["sm", "md"],
      blind: ["on", "off"],
      state: ["running", "ready", "chosen"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to an answer that scrolls, and to the buttons." },
    { keys: "Up, Down", action: "In an answer: scrolls it." },
    {
      keys: "Left, Right",
      action:
        "In the tabs: opens the next answer. In the buttons: goes to the next, without choosing.",
    },
    { keys: "Space, Enter", action: "Chooses." },
  ],
  accessibility:
    "Each answer is a region with its name and a heading, and in tabs it follows the tabs pattern. The buttons are a radio group that comes after the answers and is named by the question. The arrow keys only move in it, since choosing on the way would end a blind comparison. The states are in words. Screen readers hear when choosing becomes possible, and who is who after a blind choice. Scrolling together never moves the focus. The answers that weren't chosen turn to the quiet text colour, which has full contrast, and come back under the pointer and the focus.",
  motion:
    "Only the ring of an answer that is still coming turns. It stands still with reduced motion.",
  size: {
    limit: 4700,
    why: "It is columns and tabs in one, scrolls them together, and holds the blind choice with its words.",
  },
  variables: [
    {
      name: "--glowyx-response-comparison-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
