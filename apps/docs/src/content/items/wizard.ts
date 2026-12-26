import type {
  UseWizardReturn,
  WizardLabels,
  WizardOwnProps,
  WizardStepEntry,
  WizardStepOwnProps,
  WizardSummaryOwnProps,
  WizardTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<WizardOwnProps> = {
  steps: {
    type: "WizardStepEntry[]",
    required: true,
    description: "The steps in their order. What an entry has stands in the second table.",
  },
  step: { type: "string", description: "The current step, when you control it." },
  defaultStep: {
    type: "string",
    description: "The step to begin with. Those before it count as done. Default: the first.",
  },
  onStepChange: {
    type: "(step: string, details) => void",
    description:
      "Runs with the step people go to. `details.values` has the answers of all steps that they have left so far.",
  },
  defaultValues: {
    type: "Record<string, Record<string, any> | undefined>",
    description:
      "The answers of an earlier visit, by step. Give the fields theirs with their own `defaultValue`.",
  },
  onComplete: {
    type: "(values) => void | string | errors | Promise<…>",
    description:
      'Gets the answers of all steps that count, by step, once the last one is right. Return what is wrong, by step and field, such as `{ address: { zip: "…" } }`, or one sentence for the whole. While its promise runs, the button is busy.',
  },
  done: {
    type: "ReactNode",
    description:
      "Stands in the place of the steps once `onComplete` is through, and gets the focus. Without it the last step stays.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Gets what `validate` or `onComplete` threw. The step stays, with a message at the buttons. Without this handler the error goes to the console.",
  },
  linear: {
    type: "boolean",
    default: "true",
    description:
      "Whether each step has to be right before the next one opens. Without it people go as they like, and the last button leads to the first step that isn't done.",
  },
  layout: {
    type: '"top" | "side"',
    default: '"top"',
    description:
      "Where the progress stands: above, or at the side once the Wizard is at least 42rem wide.",
  },
  history: {
    type: "boolean",
    default: "false",
    description: "Makes the browser's Back go one step back instead of out of the page.",
  },
  labels: {
    type: "Partial<WizardLabels>",
    description: "The words, for a page in another language. See the table below.",
  },
};

const entryRows: PropDocs<WizardStepEntry> = {
  value: { type: "string", required: true, description: "Its name, by which the answers go." },
  title: { type: "string", required: true, description: "What the progress and the heading say." },
  skip: {
    type: "(values) => boolean",
    description:
      "Leaves the step out while it says true. It gets the answers of the steps before it by step, and runs again while people change them.",
  },
};

const stepProps: PropDocs<WizardStepOwnProps> = {
  value: { type: "string", required: true, description: "Which of the steps it is." },
  validate: {
    type: "(values, { values, signal }) => void | string | errors | Promise<…>",
    description:
      'Looks at the answers of this step once its Fields are right. Return what is wrong by field, such as `{ name: "…" }`, or one sentence for the whole; a field that is `undefined` there is right. The second argument has the answers of all steps, and a signal that is aborted when people go back.',
  },
  keepMounted: {
    type: "boolean",
    default: "true",
    description:
      "Keeps the step in the page while people are at another, hidden and with what they typed.",
  },
};

const titleProps: PropDocs<WizardTitleOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "Which heading it is.",
  },
};

const summaryProps: PropDocs<WizardSummaryOwnProps> = {
  answers: {
    type: "Record<string, (values) => Record<string, ReactNode>>",
    description:
      "What to show of each step: a function of its answers that gives them back by the names that people should read. true and false become Yes and No, a list stands with commas, and an answer that is missing is a dash.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "Which headings the titles of the steps are.",
  },
};

const labels: PropDocs<WizardLabels> = {
  back: { type: "string", default: '"Back"', description: "The button to the step before." },
  next: { type: "string", default: '"Next"', description: "The button to the next step." },
  finish: { type: "string", default: '"Finish"', description: "The button of the last step." },
  progress: { type: "string", default: '"Progress"', description: "Names the progress." },
  position: {
    type: "(step: number, count: number) => string",
    description: 'Said before the title of a step. Default: "Step 2 of 4".',
  },
  change: {
    type: "string",
    default: '"Change"',
    description: "The button beside a step in the summary. The title of the step is read with it.",
  },
  yes: { type: "string", default: '"Yes"', description: "What the summary shows for true." },
  no: { type: "string", default: '"No"', description: "What it shows for false." },
  failed: {
    type: "string",
    description:
      'The message when validate or onComplete throws. Default: "That didn\'t work. Check your connection and try again. What you entered is still here."',
  },
};

const returned: PropDocs<UseWizardReturn> = {
  value: { type: "string | undefined", description: "The current step." },
  index: { type: "number", description: "Its place among the steps that count, from 0." },
  count: { type: "number", description: "How many steps count." },
  isFirst: { type: "boolean", description: "Whether it is the first one." },
  isLast: { type: "boolean", description: "Whether it is the last one with these answers." },
  status: {
    type: '(step: string) => "done" | "current" | "upcoming"',
    description: "Where a step stands.",
  },
  canGoTo: {
    type: "(step: string) => boolean",
    description: "Whether people may go to a step from here.",
  },
  goTo: {
    type: "(step: string) => void",
    description: "Goes to a step. On the way forward this one is checked first.",
  },
  next: {
    type: "() => void",
    description: "Checks this step and goes to the next one, or finishes.",
  },
  previous: { type: "() => void", description: "Goes one step back, without a check." },
  values: {
    type: "WizardValues",
    description: "The answers by step, as they were when people left it.",
  },
  pending: { type: "boolean", description: "Whether a check or onComplete is under way." },
  errors: {
    type: "Record<string, string | string[]>",
    description: "What validate or onComplete said about the fields of this step.",
  },
  message: { type: "string | null", description: "What is wrong with the whole." },
};

export default {
  kind: "component",
  id: "wizard",
  title: "Wizard",
  description: "Leads through a long form one step at a time and checks each before the next.",
  category: "navigation",
  keywords: [
    "multi-step form",
    "form steps",
    "checkout steps",
    "setup assistant",
    "registration in steps",
    "review answers",
  ],
  imports: [
    "Field",
    "FieldError",
    "FieldLabel",
    "Input",
    "Wizard",
    "WizardActions",
    "WizardProgress",
    "WizardStep",
    "WizardTitle",
  ],
  usage:
    'const steps = [\n  { value: "person", title: "You" },\n  { value: "address", title: "Address" },\n];\n\nexport function Order() {\n  return (\n    <Wizard steps={steps} onComplete={({ person, address }) => console.log(person, address)}>\n      <WizardProgress />\n      <WizardStep value="person">\n        <WizardTitle />\n        <Field name="name">\n          <FieldLabel>Name</FieldLabel>\n          <Input required />\n          <FieldError />\n        </Field>\n      </WizardStep>\n      <WizardStep value="address">\n        <WizardTitle />\n        <Field name="street">\n          <FieldLabel>Street</FieldLabel>\n          <Input />\n        </Field>\n      </WizardStep>\n      <WizardActions />\n    </Wizard>\n  );\n}',
  clientUsage: true,
  examples: ["wizard-basic", "wizard-checked", "wizard-skipping", "wizard-summary", "wizard-draft"],
  exampleTitles: {
    "wizard-basic": "Three steps",
    "wizard-checked": "A name that the server knows",
    "wizard-skipping": "A step for companies only",
    "wizard-summary": "All answers before booking",
    "wizard-draft": "Going on where people left it",
  },
  notes: [
    {
      id: "when-not",
      title: "When not to use it",
      text: "A form that fits on one page is faster in one piece. For one question at a time, where the answer decides what comes next, take the `QuestionFlow`. To only show how far something is, take the `Stepper`.",
    },
    {
      id: "steps",
      title: "Each step is a form",
      text: "Put `Field`s with a `name` into a `WizardStep`. The answers have the types that a `Form` gives them; an input without a Field gives text. A step is put into the page when people first come to it, and stays there with what they typed. It has no button of its own: `WizardActions` stands once below all steps.",
    },
    {
      id: "back",
      title: "Going back",
      text: "Back never checks and never loses anything. A step that was changed and left without a check isn't done any more, so nothing unchecked reaches `onComplete`. Check the answers on your server all the same.",
    },
    {
      id: "draft",
      title: "Leaving and coming back",
      text: "Store the step and the values in `onStepChange`, and give them back as `defaultStep` and `defaultValues` the next time. Don't store a password or the number of a card. To begin again, give the Wizard another `key`.",
    },
    {
      id: "hook",
      title: "Parts of your own",
      text: "`useWizard` tells a component inside of the Wizard where people are, and has the ways on and back.",
      code: "function Percent() {\n  const { index, count } = useWizard();\n  return <p>{Math.round((index / count) * 100)} % done</p>;\n}",
    },
  ],
  props: [
    { component: "Wizard", rows: rootProps, inherits: renderNote("div") },
    { component: "WizardStepEntry", rows: entryRows },
    {
      component: "WizardStep",
      rows: stepProps,
      inherits: {
        text: "Every other prop, and ref, go to the",
        label: "Form",
        href: "/docs/components/form/",
      },
    },
    { component: "WizardTitle", rows: titleProps },
    {
      component: "WizardProgress",
      rows: { className: classNameRow },
      inherits: {
        text: "Takes the looks, the words and the children of a",
        label: "Stepper",
        href: "/docs/components/stepper/",
      },
    },
    { component: "WizardActions", rows: { render: renderRow, className: classNameRow } },
    {
      component: "WizardBack, WizardNext",
      rows: {
        children: {
          type: "ReactNode",
          description: "What the button says, in place of the word from `labels`.",
        },
      },
      inherits: {
        text: "Take every other prop of a",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "WizardSummary", rows: summaryProps, inherits: renderNote("div") },
    { component: "WizardLabels", rows: labels },
    { component: "useWizard", rows: returned },
  ],
  variants: {
    axes: {
      layout: ["top", "side"],
      progress: ["circle", "bar", "compact", "none"],
      state: ["default", "checking", "error"],
    },
    except: [
      {
        when: { layout: ["side"], progress: ["compact"] },
        why: "The compact one is for where there is no room for all steps.",
      },
      {
        when: { layout: ["side"], progress: ["none"] },
        why: "Without a progress there is no side.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter", action: "In a field: checks the step and goes on, as Next does." },
    { keys: "Tab", action: "Moves through the progress, the fields and the buttons." },
  ],
  accessibility:
    'Each step is a form with the name of its title. When people come to one, the focus goes to its heading, which reads "Step 2 of 4: Address", so give each step a `WizardTitle` as its first part. When something is wrong the focus goes to the first wrong field, and a message for the whole is announced. Back, Next and the progress are the same elements in every step.',
  motion:
    "A step fades in within 150 ms and comes 8 px from the side people go to. With reduced motion it is there at once.",
  size: {
    limit: 5_400,
    why: "One piece that checks each step, waits for servers, finds the way over skipped steps, keeps the focus, the history and all answers.",
  },
  variables: [
    {
      name: "--glowyx-wizard-gap",
      default: "1.5rem",
      description: "The space between the steps, the page and the buttons.",
      part: "wizard-layout",
    },
  ],
} as const satisfies Item;
