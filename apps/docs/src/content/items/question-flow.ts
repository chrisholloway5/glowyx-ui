import type {
  FlowProgressOwnProps,
  FlowQuestionOwnProps,
  QuestionFlowLabels,
  QuestionFlowOwnProps,
  UseQuestionFlowReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const flowProps: PropDocs<QuestionFlowOwnProps> = {
  answers: {
    type: "Record<string, FlowAnswer | undefined>",
    description: "The answers by the names of their questions, when you control them. Plain JSON.",
  },
  defaultAnswers: {
    type: "Record<string, FlowAnswer | undefined>",
    default: "{}",
    description: "The answers at the start, for people who come back.",
  },
  onAnswersChange: {
    type: "(answers) => void",
    description: "Runs at each answer with all of them, also those that are off the path by now.",
  },
  step: {
    type: "string",
    description: "The name of the question that shows, when you control it.",
  },
  defaultStep: {
    type: "string",
    description: "The question to begin with. Default: the first.",
  },
  onStepChange: {
    type: "(step: string) => void",
    description: "Runs with the name of the question people come to.",
  },
  onComplete: {
    type: "(answers) => void | Promise<void>",
    description:
      "Gets the answers of the questions on the path. While its promise runs the button is busy; when it is rejected the message stays at the last question. Without it, the last button sends the form to its action.",
  },
  done: {
    type: "ReactNode",
    description:
      "Stands in the place of the questions once onComplete is through, and gets the focus.",
  },
  autoAdvance: {
    type: "boolean",
    default: "true",
    description:
      "Goes on by itself 300 ms after a press on one choice of several. Never by the arrow keys, and never past the last question.",
  },
  letters: {
    type: "boolean",
    default: "true",
    description: "Gives each choice card a letter that chooses it.",
  },
  history: {
    type: "boolean",
    default: "false",
    description: "Makes the browser's Back go to the question before.",
  },
  animation: {
    type: '"slide" | "fade" | "none"',
    default: '"slide"',
    description: "How the next question comes in.",
  },
  size: { type: '"md" | "lg"', default: '"md"', description: "How large the question is written." },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Whether the text stands at the start or in the middle.",
  },
  labels: {
    type: "Partial<QuestionFlowLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
};

const questionProps: PropDocs<FlowQuestionOwnProps> = {
  name: { type: "string", description: "The name of its answer. Required." },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether it takes an answer to go on.",
  },
  next: {
    type: '(answer, answers) => string | "end" | undefined',
    description:
      "The name of the question after this one. Default: the next one on the page. The answer is undefined if it was passed over.",
  },
  when: {
    type: "(answers) => boolean",
    description: "Whether it is asked at all, by the answers so far. Default: always.",
  },
  validate: {
    type: "(answer, answers) => string | null | undefined",
    description:
      "Says what is wrong with an answer. The browser's own checks, such as that of an e-mail address, run too.",
  },
  children: {
    type: "ReactNode",
    description:
      "A FlowQuestionTitle, a FlowQuestionHint and the control: the first component after them. Put a picture before it in an element such as a div.",
  },
};

const progressProps: PropDocs<FlowProgressOwnProps> = {
  variant: {
    type: '"line" | "numbers"',
    default: '"line"',
    description: "A thin line, or the place in words.",
  },
};

const labels: PropDocs<QuestionFlowLabels> = {
  back: { type: "string", default: '"Back"', description: "The button to the question before." },
  next: { type: "string", default: '"Next"', description: "The button to the next question." },
  finish: { type: "string", default: '"Send"', description: "The button of the last question." },
  progress: { type: "string", default: '"Progress"', description: "Names the line." },
  place: {
    type: "({ number, count, isExact }) => string",
    description:
      'Default: "Question 3 of about 8", and without "about" once the answers can\'t change the count any more.',
  },
  required: {
    type: "string",
    default: '"Answer this question to go on."',
    description: "The message at a question without its answer.",
  },
  failed: {
    type: "(error: unknown) => string",
    description:
      'The message when onComplete fails. Default: "That didn\'t get through. Try again."',
  },
};

const returned: PropDocs<UseQuestionFlowReturn> = {
  step: { type: "string", description: "The question that shows." },
  path: { type: "string[]", description: "The questions of this path, those to come included." },
  number: { type: "number", description: "The place of the question in the path, from 1." },
  count: { type: "number", description: "How many questions the path has." },
  isExact: {
    type: "boolean",
    description: "False while the answers can still change the count.",
  },
  progress: { type: "number", description: "From 0 to 1. It never goes back." },
  isFirst: { type: "boolean", description: "Whether it is the first question." },
  isLast: { type: "boolean", description: "Whether it is the last one with these answers." },
  status: { type: '"question" | "sending" | "done"', description: "Where the flow stands." },
  error: { type: "string", description: "What is wrong with the question that shows." },
  answers: { type: "FlowAnswers", description: "All answers." },
  setAnswer: {
    type: "(name: string, answer) => void",
    description:
      "Links a control of your own, or one that stands deeper in its question than the first level.",
  },
  goNext: {
    type: "() => void",
    description: "Checks the question and goes to the next one, or finishes.",
  },
  goBack: { type: "() => void", description: "Goes to the question before." },
};

export default {
  kind: "component",
  id: "question-flow",
  title: "Question Flow",
  description: "Asks one question at a time and chooses the next by the answer.",
  category: "forms",
  keywords: [
    "survey",
    "quiz",
    "onboarding",
    "one question per page",
    "conditional questions",
    "branching",
    "conversational form",
  ],
  size: {
    limit: 5400,
    why: "It works out the path by the answers, checks and links each control, and keeps focus, letters and history.",
  },
  imports: [
    "ChoiceCardTitle",
    "FlowActions",
    "FlowProgress",
    "FlowQuestion",
    "FlowQuestionTitle",
    "Input",
    "QuestionFlow",
    "RadioCard",
    "RadioGroup",
  ],
  usage:
    'export function Welcome() {\n  return (\n    <QuestionFlow onComplete={(answers) => console.log(answers)} done="Thank you">\n      <FlowProgress />\n      <FlowQuestion name="plan" required>\n        <FlowQuestionTitle>Who is it for?</FlowQuestionTitle>\n        <RadioGroup>\n          <RadioCard value="me">\n            <ChoiceCardTitle>Just me</ChoiceCardTitle>\n          </RadioCard>\n          <RadioCard value="team">\n            <ChoiceCardTitle>My team</ChoiceCardTitle>\n          </RadioCard>\n        </RadioGroup>\n      </FlowQuestion>\n      <FlowQuestion name="team" when={({ plan }) => plan === "team"}>\n        <FlowQuestionTitle>What is your team called?</FlowQuestionTitle>\n        <Input />\n      </FlowQuestion>\n      <FlowActions />\n    </QuestionFlow>\n  );\n}',
  clientUsage: true,
  examples: [
    "question-flow-basic",
    "question-flow-branches",
    "question-flow-mixed",
    "question-flow-resume",
    "question-flow-first-steps",
  ],
  exampleTitles: {
    "question-flow-basic": "Five questions",
    "question-flow-branches": "The next question depends on the answer",
    "question-flow-mixed": "Stars, several choices and a text",
    "question-flow-resume": "Going on where people left it",
    "question-flow-first-steps": "After signing up",
  },
  notes: [
    {
      id: "when-not",
      title: "When not to use it",
      text: "For surveys, quizzes and first steps. A form that people know, such as an address, is faster with all its fields on one page. For several fields on each step and a list of the steps, take the `Stepper`.",
    },
    {
      id: "path",
      title: "The path",
      text: "`when` leaves a question out, `next` jumps. Whoever goes back and answers in another way gets another path: the answers that are off it are kept, in case people return, and `onComplete` doesn't get them. While answers can still change the way, the count says `about`.",
    },
    {
      id: "store",
      title: "Leaving and coming back",
      text: "The answers and the step are plain JSON. Store both when they change and give them back as `defaultAnswers` and `defaultStep`. To begin again, also after the end, give the QuestionFlow another `key`.",
    },
    {
      id: "own-control",
      title: "Controls",
      text: "Any control with `defaultValue` and `onValueChange` is linked by standing in the question. For another one, such as a Switch, or for one deeper inside, call `useQuestionFlow` in a component of yours and use `setAnswer`.",
      code: 'function Newsletter() {\n  const { answers, setAnswer } = useQuestionFlow();\n  return (\n    <Switch\n      aria-label="Newsletter"\n      checked={answers.newsletter === true}\n      onCheckedChange={(on) => setAnswer("newsletter", on)}\n    />\n  );\n}',
    },
    {
      id: "no-script",
      title: "Without scripts",
      text: "All questions stand below each other in one form. Give the QuestionFlow an `action` if it should work then.",
    },
  ],
  props: [
    {
      component: "QuestionFlow",
      rows: flowProps,
      inherits: {
        text: "Every other prop, and ref, go to the form. See",
        label: "form on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form",
      },
    },
    { component: "FlowQuestion", rows: questionProps },
    { component: "FlowProgress", rows: progressProps, inherits: renderNote("div") },
    { component: "FlowActions", rows: { render: renderRow, className: classNameRow } },
    { component: "QuestionFlowLabels", rows: labels },
    { component: "useQuestionFlow", rows: returned },
  ],
  variants: {
    axes: {
      size: ["md", "lg"],
      align: ["start", "center"],
      progress: ["line", "numbers", "none"],
      state: ["question", "error", "sending", "done"],
    },
    except: [
      {
        when: { state: ["sending"], align: ["center"] },
        why: "The busy button is drawn once for each size.",
      },
      {
        when: { state: ["sending"], progress: ["numbers", "none"] },
        why: "The busy button is drawn once for each size.",
      },
      {
        when: { state: ["done"], progress: ["numbers"] },
        why: "At the end there is no place to say.",
      },
    ],
  },
  keyboard: [
    {
      keys: "A to Z",
      action: "Chooses the card with that letter and goes on, inside the question.",
    },
    {
      keys: "Arrow keys",
      action: "Move through the choices of a single choice. They never go on by themselves.",
    },
    {
      keys: "Enter",
      action: "Goes on, from a choice and from a line of text. In a Textarea it makes a new line.",
    },
    { keys: "Control + Enter", action: "Goes on from a Textarea." },
  ],
  accessibility:
    'Each question is a group named by its title. The focus goes there at every step, so a screen reader reads the question and its place, "Question 3 of about 8". Only a press or a letter goes on by itself, never the arrow keys, which would change the page for those who only look at the choices (WCAG 3.2.2). An error stops people there: the focus goes to the control, which the message describes, or the message is read if the focus is there already. Letters work only while the focus is in the question. The title is an h2; render changes that.',
  motion:
    "The next question fades in and slides 16px within 200 ms: from below on the way on, from above on the way back. With reduced motion it only fades.",
  variables: [
    {
      name: "--glowyx-question-flow-width",
      default: "40rem",
      description: "The most width of the form.",
    },
    {
      name: "--glowyx-question-flow-gap",
      default: "1.5rem",
      description: "The space between the progress, the question and the buttons.",
    },
  ],
} as const satisfies Item;
