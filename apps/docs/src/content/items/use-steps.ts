import type { UseStepsOptions, UseStepsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseStepsOptions> = {
  steps: {
    type: "readonly Step[]",
    description: "The steps by name, in their order. Step is the names themselves, as strings.",
  },
  value: { type: "Step", description: "The current step, when you keep it yourself." },
  defaultValue: {
    type: "Step",
    default: "the first",
    description: "The step to begin with, when the hook keeps it.",
  },
  onValueChange: {
    type: "(value: Step) => void",
    description:
      "Called with the step people go to, and with the one that takes over when the current step is gone.",
  },
  completed: {
    type: "readonly string[]",
    default: "every step before the current one",
    description: "The steps that are done, for flows in which people jump.",
  },
  linear: {
    type: "boolean",
    default: "false",
    description:
      "Whether people may go forward only as far as the first step that isn't done. Going back is always free.",
  },
};

const rows: PropDocs<UseStepsReturn> = {
  value: {
    type: "Step | undefined",
    description: "The current step. undefined while the list is empty.",
  },
  index: {
    type: "number",
    description: "Its place, counted from 0. -1 while the list is empty.",
  },
  count: { type: "number", description: "How many steps there are." },
  isFirst: { type: "boolean", description: "Whether the current step is the first." },
  isLast: { type: "boolean", description: "Whether the current step is the last." },
  status: {
    type: '(step: string) => "done" | "current" | "upcoming"',
    description: 'Where a step stands. The current one is "current", also when it is done.',
  },
  canGoTo: {
    type: "(step: string) => boolean",
    description: "Whether people may go to a step from here.",
  },
  goTo: { type: "(step: string) => void", description: "Goes to a step, if canGoTo allows it." },
  next: {
    type: "() => void",
    description:
      "Goes one step on, with linear too: calling it says that the step is finished. At the end it does nothing.",
  },
  previous: {
    type: "() => void",
    description: "Goes one step back. At the start it does nothing.",
  },
};

export default {
  kind: "hook",
  id: "use-steps",
  title: "useSteps",
  description: "Keeps the place in a list of steps: where you are, what is done, where you may go.",
  category: "hooks",
  keywords: ["wizard", "stepper", "multi-step form", "checkout", "onboarding", "progress"],
  imports: ["Button", "useSteps"],
  usage:
    'const steps = ["address", "payment", "review"];\n\nexport function Checkout() {\n  const { value, index, count, isLast, next } = useSteps({ steps });\n\n  return (\n    <>\n      <p>\n        Step {index + 1} of {count}: {value}\n      </p>\n      <Button disabled={isLast} focusableWhenDisabled onClick={next}>\n        Next\n      </Button>\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-steps-basic", "use-steps-jumping", "use-steps-changing"],
  exampleTitles: { "use-steps-changing": "Steps that come and go" },
  notes: [
    {
      id: "next",
      title: "Check a step before going on",
      text: "The hook doesn't know whether a step is filled in. Call `next` once it is: after your own check, or after an `await`. It goes on from where people are by then.",
      code: "async function submit() {\n  if (await save()) next();\n}",
    },
    {
      id: "a-step-that-is-gone",
      title: "When the current step goes away",
      text: "Give the steps that apply now, and leave out the others. If the current one is no longer in the list, the nearest step before it takes over, and `onValueChange` says so. An empty list, while you load, changes nothing: the place is found again once the steps are there.",
    },
  ],
  signature: "useSteps<Step extends string>(options: UseStepsOptions<Step>): UseStepsReturn<Step>",
  parameters: {
    "options.steps": options.steps,
    "options.value": options.value,
    "options.defaultValue": options.defaultValue,
    "options.onValueChange": options.onValueChange,
    "options.completed": options.completed,
    "options.linear": options.linear,
  },
  returns: {
    type: "UseStepsReturn<Step>",
    description: "The place, and the ways to change it.",
    rows,
  },
  accessibility:
    'The hook draws nothing. Put `aria-current="step"` on the current step, and tell screen readers of a change, with a live region or by moving the focus to the new step\'s heading. Give a button that is disabled at either end `focusableWhenDisabled`, or the focus is lost when people get there.',
} as const satisfies Item;
