import type { SplitInputOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<SplitInputOwnProps> = {
  items: {
    type: "readonly SplitInputItem[]",
    description:
      "The lines, up to about twelve: value and label, and if you like description, min, max, locked and color.",
  },
  value: {
    type: "Record<string, number>",
    description: "What each line has, when you control it. A line that is empty isn't in it.",
  },
  defaultValue: {
    type: "Record<string, number>",
    default: 'nothing, or even parts with "linked"',
    description: "What each line has at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      'Runs with each new value, many times in a drag. details has the event, the item that was changed and a reason: "input", "slider" or "share".',
  },
  onValueCommitted: {
    type: "(value, details) => void",
    description:
      "Runs once at the end of a drag, after each key, and when a typed number is finished.",
  },
  total: {
    type: "number",
    default: "100",
    description:
      "What all lines are together. With 0 there is nothing to share, and it is disabled.",
  },
  step: {
    type: "number",
    default: "1",
    description:
      "What each line is a multiple of, such as 0.01 for money. It should fit into the total.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    default: "percent when the total is 100, else plain",
    description: "How the numbers are written.",
  },
  mode: {
    type: '"free" | "linked"',
    default: '"free"',
    description:
      '"free" lets the lines be anything and checks the sum when the form is sent. "linked" takes from the others what one line gets, so that the sum always holds.',
  },
  control: {
    type: '"field" | "slider" | "both"',
    default: '"both"',
    description: "What each line has.",
  },
  showBar: { type: "boolean", default: "true", description: "The bar with all shares." },
  allowRest: {
    type: "boolean",
    default: "false",
    description: 'Whether something may be left with "free". Too much is never right.',
  },
  onLockedChange: {
    type: "(locked: string[]) => void",
    description: "Runs with the value of every locked line after a lock was pressed.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the fields: 32 or 40px.",
  },
  labels: {
    type: "Partial<SplitInputLabels>",
    description:
      "The words, for another language: left, over, complete, share, sum, total, mismatch, lock and othersChanged.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  name: {
    type: "string",
    description:
      "The name in the form's data: each line is sent as budget.design. With only the name of a Field around it, the lines are sent under that one, in their order.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Refuses to be left empty. What is filled in has to add up without it too.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes it out of use. A form gets nothing.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read and is sent, but not changed.",
  },
};

export default {
  kind: "component",
  id: "split-input",
  title: "Split Input",
  description: "Shares 100 percent, or any total, between several lines, and says what is left.",
  category: "forms",
  keywords: ["percentage", "allocation", "budget", "split bill", "constant sum", "distribution"],
  imports: ["SplitInput"],
  usage:
    'export function Budget() {\n  return (\n    <SplitInput\n      aria-label="Budget"\n      name="budget"\n      items={[\n        { value: "design", label: "Design" },\n        { value: "build", label: "Build" },\n        { value: "test", label: "Test" },\n      ]}\n    />\n  );\n}',
  examples: ["split-input-budget", "split-input-points", "split-input-linked", "split-input-money"],
  exampleTitles: {
    "split-input-budget": "Shares of a budget",
    "split-input-points": "100 points over five wishes",
    "split-input-linked": "A mix that always adds up",
    "split-input-money": "A bill in cents",
  },
  notes: [
    {
      id: "free-or-linked",
      title: "Free or linked",
      text: "With `free` people type each number as they know it, and nothing they have typed changes by itself. The line below says what is left, and an error comes only when the form is sent. Take `linked` where the numbers are a balance to play with, such as a mix of funds: what one line gets is taken from the others, in proportion to what they have. A lock keeps a line out of that.",
    },
    {
      id: "rounding",
      title: "Nothing gets lost",
      text: "All sums are counted in whole steps, so three lines of 100 are 34, 33 and 33. `splitEvenly` does the same without the component, on a server too.",
      code: "splitEvenly(100, 3); // [34, 33, 33]\nsplitEvenly(86.5, 3, 0.01); // [28.84, 28.83, 28.83]",
    },
    {
      id: "form",
      title: "In a form",
      text: "Each line is sent under a name of its own: `budget.design`, `budget.build`. A line that was left empty is sent as 0. If all of them are empty, nothing is sent, and `required` refuses it. Give the Field around it the name `budget` too, so that an error of your server finds it.",
    },
  ],
  props: [
    {
      component: "SplitInput",
      rows: props,
      inherits: {
        text: "Also takes any div attribute.",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Global_attributes",
      },
    },
  ],
  variants: {
    axes: {
      mode: ["free", "linked"],
      size: ["sm", "md"],
      control: ["field", "slider", "both"],
      showBar: ["yes", "no"],
      state: ["default", "some left", "too much", "locked line", "disabled", "read-only"],
    },
    except: [
      {
        when: { mode: ["linked"], state: ["some left", "too much"] },
        why: "Linked lines always add up.",
      },
    ],
  },
  size: {
    limit: 5_000,
    why: "It is a whole group: a field, a slider and a lock for each line, the bar, what is left, and one value for the form.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes from line to line: slider, number, lock." },
    { keys: "Up or Down Arrow", action: "One step more or less, in a number and on a slider." },
    { keys: "Shift + Up or Down Arrow", action: "Ten steps." },
    { keys: "Home, End", action: "On a slider: to the least and to the most of its line." },
    { keys: "Enter", action: "In a number: sends the form." },
  ],
  accessibility:
    'A group with the name of its Field, or of your `aria-label`. Each slider and each number is named by its line, and a slider says "35 percent". What is left is in the description of the group, and is said after a pause when it has changed. With `linked` a screen reader says once that the other lines changed too. A lock is a pressed button, "Keep Design at 20%". The bar and its colours only repeat what the numbers say.',
} as const satisfies Item;
