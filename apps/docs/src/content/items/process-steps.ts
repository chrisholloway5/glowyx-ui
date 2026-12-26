import type { ProcessStepMetaOwnProps, ProcessStepOwnProps, ProcessStepsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<ProcessStepsOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "ProcessSteps, straight in it: a fragment is fine, and a component of your own that takes a status prop. And a ProcessStepsSummary, before or after them.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Below each other, or side by side. Side by side needs 7rem for each step, and where there is less they stand below each other.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "How much room a step takes: marks of 24 or 20px.",
  },
  label: {
    type: "string",
    description: 'What runs, such as "Deploy of main". Names the list for screen readers.',
  },
  foldDone: {
    type: "boolean",
    default: "false",
    description:
      'Folds the finished steps at the start into one row, "12 done", from three of them on.',
  },
  announceSteps: {
    type: "boolean",
    default: "false",
    description:
      "Whether each step is said aloud as it begins. Without it, only the end, a failure and a step that waits for somebody are.",
  },
  labels: {
    type: "Partial<ProcessStepsLabels>",
    description:
      "The words, for another language: status holds one for each state, progress, summary and folded are functions of the numbers.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the percentages and durations. Default the visitor's own.",
  },
};

const stepProps: PropDocs<ProcessStepOwnProps> = {
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped" | "skipped"',
    default: '"pending"',
    description:
      "Where it is. waiting needs a person to go on. After a step that failed or was stopped, a pending one is drawn as skipped.",
  },
  progress: {
    type: "number | null",
    description:
      "How far a running step has got, from 0 to 100. Without it, or with null, the ring turns.",
  },
  open: {
    type: "boolean",
    description: "Whether its ProcessStepContent is open, when you decide that.",
  },
  defaultOpen: {
    type: "boolean",
    description:
      "Whether it is open from the start. Without it, it opens by itself while it runs, waits for somebody or has failed, until somebody opens or closes it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when somebody opens or closes it, but not when it does so by itself.",
  },
};

const metaProps: PropDocs<ProcessStepMetaOwnProps> = {
  startedAt: {
    type: "Date | number | string",
    description:
      "When the step began. It then writes how long it has taken, second by second while the step runs.",
  },
  endedAt: {
    type: "Date | number | string",
    description:
      "When it ended. Pass it as soon as you know it: a page that is opened later can't tell.",
  },
  children: {
    type: "ReactNode",
    description: "What to write instead of the duration: a time, a size, a name.",
  },
};

export default {
  kind: "component",
  id: "process-steps",
  title: "Process Steps",
  description: "Follows a job that runs in steps: what is done, what runs, what failed.",
  category: "feedback",
  keywords: [
    "pipeline",
    "deploy status",
    "job progress",
    "build steps",
    "import progress",
    "order tracking",
    "step status",
  ],
  imports: ["ProcessStep", "ProcessStepMeta", "ProcessStepTitle", "ProcessSteps"],
  usage:
    'export function Deploy({ steps }: {\n  steps: { id: string; name: string; status: "pending" | "running" | "done" | "error"; startedAt?: number; endedAt?: number }[];\n}) {\n  return (\n    <ProcessSteps label="Deploy">\n      {steps.map((step) => (\n        <ProcessStep key={step.id} status={step.status}>\n          <ProcessStepTitle>{step.name}</ProcessStepTitle>\n          <ProcessStepMeta startedAt={step.startedAt} endedAt={step.endedAt} />\n        </ProcessStep>\n      ))}\n    </ProcessSteps>\n  );\n}',
  examples: [
    "process-steps-basic",
    "process-steps-failed",
    "process-steps-horizontal",
    "process-steps-nested",
    "process-steps-long",
  ],
  exampleTitles: {
    "process-steps-basic": "A deploy that runs",
    "process-steps-failed": "A failure, with its log and another try",
    "process-steps-horizontal": "An order, side by side",
    "process-steps-nested": "Jobs that run at the same time",
    "process-steps-long": "Many steps, the finished ones folded",
  },
  notes: [
    {
      id: "not-a-form",
      title: "Not the steps of a form",
      text: "These steps run by themselves, so nothing about them looks as if it could be pressed, but the title of a step that has more to show. For steps that a person walks through, use the pieces for navigation, and for things that have happened, `Timeline`.",
    },
    {
      id: "more-to-show",
      title: "Steps with more to show",
      text: "With a `ProcessStepContent` in it, a step's title is a button. The step that runs is open and closes when it is done. A step that somebody has opened or closed stays as it is, unless it fails: then it opens, so the reason and the button to try again are there.",
    },
    {
      id: "order",
      title: "What ProcessSteps reads",
      text: "To count the steps, to skip those after a failure and to write the summary, it reads the `status` of the elements straight in it, on a server too. So a component of your own around a `ProcessStep` should take a `status` prop and pass it on.",
      code: "<ProcessSteps>\n  {jobs.map((job) => (\n    <DeployStep key={job.id} status={job.status} job={job} />\n  ))}\n</ProcessSteps>",
    },
  ],
  props: [
    { component: "ProcessSteps", rows: listProps, inherits: partsNote },
    { component: "ProcessStep", rows: stepProps },
    { component: "ProcessStepMeta", rows: metaProps },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      density: ["comfortable", "compact"],
      status: ["pending", "running", "waiting", "done", "error", "stopped", "skipped"],
    },
    except: [
      {
        when: { orientation: ["horizontal"], status: ["waiting", "stopped"] },
        why: "The marks are the same as below each other.",
      },
    ],
  },
  size: {
    limit: 4600,
    why: "Six parts with seven states, the CSS that puts them side by side where there is room, and the sentence that sums them up.",
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the titles of the steps that have more to show." },
    { keys: "Enter, Space", action: "Opens or closes the step." },
  ],
  accessibility:
    "An ordered list, named by label. Each title is followed by the state in words, and a running step has aria-current. A failure, a step that waits for somebody and the end are said politely, and with announceSteps each step. The marks differ by their sign and not only by colour. Durations are read in full.",
  motion:
    "The ring of a running step turns, or fills with its progress. The line behind a finished step runs down in 300 ms. With reduced motion the ring is a dashed one that stands still, and the line is there at once.",
  variables: [
    {
      name: "--glowyx-process-steps-mark-size",
      default: "1.5rem",
      description: "How large the mark of a step is.",
      part: "process-step-mark",
    },
  ],
} as const satisfies Item;
