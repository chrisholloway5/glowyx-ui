import type {
  StepperContentOwnProps,
  StepperItemOwnProps,
  StepperLabels,
  StepperOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const stepperProps: PropDocs<StepperOwnProps> = {
  steps: {
    type: "readonly string[]",
    description: "Required. The steps by name, in their order.",
  },
  titles: {
    type: "Record<string, ReactNode>",
    description:
      "The words for the steps, by their names. With them the Stepper draws the whole list itself, above its children.",
  },
  value: { type: "string", description: "The current step, when you hold it yourself." },
  defaultValue: { type: "string", default: "the first", description: "The step to begin with." },
  onValueChange: {
    type: "(value: string) => void",
    description:
      "Called with the step people go to, and with the one that takes over when the current step is gone from the list.",
  },
  completed: {
    type: "readonly string[]",
    default: "every step before the current one",
    description:
      "The steps that are done, for tasks in which people jump. Name the current one too and it has its tick.",
  },
  linear: {
    type: "boolean",
    default: "false",
    description:
      "Whether people may go forward only as far as the first step that isn't done. Going back is always free.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Only shows how far it is. Nothing in it can be pressed or focused.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes all steps out of use, such as while the last one is sent.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Puts the steps beside each other or below each other.",
  },
  narrow: {
    type: '"compact" | "vertical"',
    default: '"compact"',
    description:
      "What a horizontal one becomes in a box without room for all names. compact keeps the name of the current step only, and in a very narrow box shows nothing but that step. vertical puts the steps below each other.",
  },
  variant: {
    type: '"circle" | "bar" | "compact"',
    default: '"circle"',
    description:
      "Circles with numbers, thin bars above the names, or only the current step with a ring that shows how far it is.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Circles of 24, 32 or 40px." },
  label: {
    type: "string",
    default: '"Progress"',
    description: 'The name of the list for screen readers, such as "Your order".',
  },
  labels: {
    type: "Partial<StepperLabels>",
    description: "The words it writes itself, for another language. See below.",
  },
};

const itemProps: PropDocs<StepperItemOwnProps> = {
  value: {
    type: "string",
    description: "Required. Which of the steps it is. One that isn't among them draws nothing.",
  },
  status: {
    type: '"error" | "loading" | "warning"',
    description:
      "What has come up in this step. It stays wherever people are, and a step that is done keeps it too.",
  },
  optional: {
    type: "boolean",
    default: "false",
    description: "Says under the name that the step may be left out.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the step out of use." },
};

const contentProps: PropDocs<StepperContentOwnProps> = {
  value: {
    type: "string",
    default: "that of the item around it",
    description: "The step it belongs to. Required outside a StepperItem.",
  },
  keepMounted: {
    type: "boolean",
    default: "false",
    description:
      "Keeps it in the page, hidden, while people are at another step, so that what they typed is still there.",
  },
};

const labels: PropDocs<StepperLabels> = {
  position: {
    type: "(step: number, count: number) => string",
    default: '"Step 2 of 5"',
    description: "Where a step stands. Read before each name, and seen in the compact form.",
  },
  completed: {
    type: "string",
    default: '"completed"',
    description: "Read after the name of a step that is done.",
  },
  error: {
    type: "string",
    default: '"needs attention"',
    description: "Read after the name of a step with an error.",
  },
  warning: {
    type: "string",
    default: '"has a warning"',
    description: "Read after the name of a step with a warning.",
  },
  loading: {
    type: "string",
    default: '"loading"',
    description: "Read after the name of a step that is being checked.",
  },
  optional: {
    type: "string",
    default: '"Optional"',
    description: "Stands under the name of a step that may be left out.",
  },
};

export default {
  kind: "component",
  id: "stepper",
  title: "Stepper",
  description: "Shows the steps of a task: what is done, where you are and what comes.",
  category: "navigation",
  keywords: ["steps", "wizard", "progress", "checkout", "multi-step form", "onboarding", "stages"],
  imports: ["Stepper"],
  usage:
    'const steps = ["cart", "address", "payment"];\n\nexport function OrderSteps() {\n  return (\n    <Stepper\n      steps={steps}\n      titles={{ cart: "Cart", address: "Address", payment: "Payment" }}\n      defaultValue="address"\n      label="Your order"\n    />\n  );\n}',
  examples: [
    "stepper-basic",
    "stepper-vertical",
    "stepper-bar",
    "stepper-errors",
    "stepper-links",
    "stepper-progress-only",
  ],
  exampleTitles: {
    "stepper-vertical": "Vertical, with forms between the steps",
    "stepper-bar": "Bars",
    "stepper-errors": "A step that needs attention",
    "stepper-links": "Steps that are pages",
    "stepper-progress-only": "Only the progress",
  },
  notes: [
    {
      id: "room",
      title: "The room it has",
      text: 'A horizontal Stepper looks at the width of its own box, not of the window, so it is right in a dialog too. With room for all it shows every name. With less it shows the circles and the name of the current step, and in a very narrow box only that step, with "Step 2 of 5" above it. How much room that takes depends on the number of steps. Nobody can go back in the narrowest form, so keep a Back button beside it, or say `narrow="vertical"`.',
    },
    {
      id: "parts",
      title: "Titles or parts",
      text: "`titles` is the short way. Write the parts out when a step has a description, a status, an icon or a link. Steps that only show progress keep their `StepperTrigger` too: with `readOnly` it is a plain box.",
      code: '<StepperList>\n  <StepperItem value="address" status="error">\n    <StepperTrigger>\n      <StepperIndicator />\n      <StepperTitle>Address</StepperTitle>\n      <StepperDescription>Where we deliver</StepperDescription>\n    </StepperTrigger>\n  </StepperItem>\n</StepperList>',
    },
    {
      id: "what-it-asks-for",
      title: "What a step asks for",
      text: "Put a `StepperContent` below the list, with the `value` of its step, or in the item of a vertical Stepper, where it stands between the lines. When people go on by a button, move the focus to the heading or the first field of the next step yourself: a Stepper doesn't take the focus away from anything.",
    },
    {
      id: "links",
      title: "Steps with an address",
      text: "Give `StepperTrigger` your router's link in `render`. The link then does what links do, and `onValueChange` isn't called for it: read the `value` from the address.",
      code: '<StepperTrigger render={<Link href="/booking/room" />}>',
    },
    {
      id: "changing-steps",
      title: "Steps that come and go",
      text: "The current step is kept by its name, not by its number. When one is added before it, people stay where they are. When the current one is taken away, the nearest step before it takes over and `onValueChange` says so.",
    },
  ],
  props: [
    { component: "Stepper", rows: stepperProps, inherits: partsNote },
    { component: "StepperItem", rows: itemProps },
    { component: "StepperContent", rows: contentProps },
    { component: "StepperLabels", rows: labels },
  ],
  size: {
    limit: 5_000,
    why: "Each part has classes for a row, a column and the forms in between, so that no script has to measure.",
  },
  variants: {
    axes: {
      variant: ["circle", "bar", "compact"],
      orientation: ["horizontal", "vertical"],
      size: ["sm", "md", "lg"],
      state: ["upcoming", "current", "done", "error", "warning", "loading", "disabled"],
    },
    except: [
      {
        when: { variant: ["compact"], orientation: ["vertical"] },
        why: "The compact form shows one step, which has no direction.",
      },
      {
        when: { variant: ["compact"], state: ["upcoming", "done", "warning", "disabled"] },
        why: "The compact form shows the current step only.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the steps, one by one, those that are locked too." },
    { keys: "Enter or Space", action: "Goes to the step. Enter follows one that is a link." },
  ],
  accessibility:
    'An ordered list in a landmark with a name, and one step with aria-current="step". These are no tabs: there are no arrow keys, and Tab stops at each step. A step reads "Step 2 of 5, Address, completed", also where there is no room to show its name. With linear, a step that can\'t be reached yet keeps its place in the Tab order and has aria-disabled="true". Read-only and compact ones are a plain list. With StepperContent inside the items the list is a named group and no landmark. Done has a tick, an error and a warning have a mark, so colour is never the only sign. The Stepper doesn\'t announce a change: move the focus to the new step\'s content, and that is read.',
  motion:
    "The line to the next step fills over 300 ms when a step gets done, and a circle changes colour over 150 ms. With reduced motion both are there at once, and the spinner of a loading step stands still.",
  variables: [
    {
      name: "--glowyx-stepper-mark-size",
      default: "2rem",
      description: "How large the circle of a step is.",
      part: "stepper-indicator",
    },
  ],
} as const satisfies Item;
