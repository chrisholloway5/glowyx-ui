import type {
  PromptTemplateActionsOwnProps,
  PromptTemplateField,
  PromptTemplateLabels,
  PromptTemplateOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<PromptTemplateOwnProps> = {
  template: {
    type: "string",
    description:
      'The prompt, with a name in braces for each gap: "Write a {tone} reply". A plain brace is written twice.',
  },
  fields: {
    type: "Record<string, PromptTemplateField>",
    description:
      "What is known of each gap, by its name. One that isn't here is a required text, called by its name.",
  },
  values: {
    type: "Record<string, string>",
    description: "What stands in the gaps, when you keep it yourself.",
  },
  defaultValues: {
    type: "Record<string, string>",
    description: "What stands in the gaps to begin with.",
  },
  onValuesChange: {
    type: "(values: Record<string, string>) => void",
    description: "Called when somebody fills a gap, with all the values.",
  },
  onUse: {
    type: "(text: string, values: Record<string, string>) => unknown",
    description:
      "Called with the finished text and the values in it, once nothing is missing. Return a promise and the button waits for it.",
  },
  layout: {
    type: '"inline" | "form"',
    default: '"inline"',
    description: "The gaps stand in the sentence, or as fields under it.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text, the fields and the buttons.",
  },
  showMissing: {
    type: "boolean",
    default: "false",
    description: "Marks the empty gaps from the start, and not only after a press on Use.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  label: {
    type: "string",
    default: '"Prompt template"',
    description: "The name of the form, for screen readers.",
  },
  labels: {
    type: "Partial<PromptTemplateLabels>",
    description: "The words it writes itself, for a page in another language.",
  },
};

const fieldRows: PropDocs<PromptTemplateField> = {
  label: {
    type: "string",
    description: "What the gap is called. Default its name, with spaces for _ and -.",
  },
  description: { type: "string", description: "What to write in it, in a sentence." },
  options: {
    type: "(string | { value: string; label?: string })[]",
    description: "Makes it a choice. The value goes into the text, the label is what people read.",
  },
  placeholder: {
    type: "string",
    description: "Shown while it is empty, as an example. Default its label.",
  },
  defaultValue: { type: "string", description: "What it begins with." },
  required: {
    type: "boolean",
    default: "true",
    description: "Whether the prompt is of no use without it. A choice that isn't has None in it.",
  },
  multiline: {
    type: "boolean",
    default: "false",
    description: "Takes several lines, as for a letter that somebody pastes.",
  },
};

const labelRows: PropDocs<PromptTemplateLabels> = {
  use: {
    type: "string",
    default: '"Use"',
    description: "The button that hands over the finished text.",
  },
  preview: {
    type: "string",
    default: '"Preview"',
    description: "The button that shows the finished text.",
  },
  none: { type: "string", default: '"None"', description: "Leaves out a choice that is optional." },
  missing: {
    type: "(label: string) => string",
    default: '"“topic” is still empty."',
    description: "Said of a gap that is empty and may not be.",
  },
};

const actionsProps: PropDocs<PromptTemplateActionsOwnProps> = {
  showPreview: {
    type: "boolean",
    default: "true",
    description: "Whether there is a button that shows the finished text.",
  },
};

export default {
  kind: "component",
  id: "prompt-template",
  title: "Prompt Template",
  description:
    "A ready-made prompt with gaps to fill in, so people needn't start from an empty box.",
  category: "ai",
  keywords: [
    "prompt library",
    "prompt variables",
    "placeholders",
    "fill in the blanks",
    "mad libs",
    "saved prompt",
    "slots",
  ],
  imports: ["PromptTemplate"],
  usage:
    'export function Reply({ ask }: { ask: (prompt: string) => void }) {\n  return (\n    <PromptTemplate\n      template="Write a {tone} reply to {name} about {topic}."\n      fields={{ tone: { options: ["friendly", "formal"] } }}\n      onUse={ask}\n    />\n  );\n}',
  clientUsage: true,
  examples: ["prompt-template-inline", "prompt-template-form", "prompt-template-library"],
  exampleTitles: {
    "prompt-template-inline": "A sentence with three gaps",
    "prompt-template-form": "With explained fields",
    "prompt-template-library": "A library that fills the prompt",
  },
  notes: [
    {
      id: "gaps",
      title: "Gaps",
      text: "A gap is a name in braces that begins with a letter: `{topic}`, `{first name}`. The same name twice is one value, and the second place shows it. Write a plain brace twice, `{{`. Braces round anything else, as in a piece of JSON, stay as they are.",
    },
    {
      id: "nothing-missing",
      title: "Never sent half empty",
      text: "Every gap has to be filled unless its field says `required: false`. A press on Use goes to the first empty one, and `onUse` isn't called. A gap that may stay empty leaves no double space behind. What people type goes in once, as it is: `{name}` inside a value isn't filled in again.",
    },
    {
      id: "server",
      title: "Without the component",
      text: "`fillPromptTemplate` gives the finished text and the names of what is missing, and `parsePromptTemplate` the plain texts and gaps. In a server component import both from `glowyx-ui/lib/prompt-template-parts`, or check there again what came from the browser.",
      code: 'const { text, missing } = fillPromptTemplate("Explain {topic} in {length}.", { topic: "tides" });\n// missing: ["length"]',
    },
    {
      id: "form",
      title: "It is a form",
      text: 'Don\'t put it inside another one, such as a PromptInput: stand it beside that, or open it in a Popover or a Dialog. Any button with `type="submit"` in it does what Use does, and one with `type="reset"` brings back the `defaultValues`.',
    },
  ],
  props: [
    { component: "PromptTemplate", rows: rootProps, inherits: partsNote },
    { component: "fields", rows: fieldRows },
    { component: "labels", rows: labelRows },
    { component: "PromptTemplateActions", rows: actionsProps },
    { component: "PromptTemplateText", rows: { render: renderRow, className: classNameRow } },
  ],
  variants: {
    axes: {
      layout: ["inline", "form"],
      size: ["sm", "md", "lg"],
      state: ["empty", "filled", "invalid"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To the next gap." },
    { keys: "Enter", action: "Uses the prompt, or goes to the first gap that is empty." },
    { keys: "Ctrl or Cmd + Enter", action: "The same from a gap of several lines." },
  ],
  accessibility:
    'A form with a name. Each gap is a control named after its label, so one hears “tone, edit” and not just a box, and `description` is read after it. An empty gap is marked as invalid and described by its message, and the focus goes there. With `layout="form"` the whole sentence can be read above the fields, with the values in it. A dashed line, not only a colour, tells an empty gap.',
  motion: "Only the colours of a gap change, over 150 ms, and at once with reduced motion.",
  size: { limit: 4200, why: "Two layouts, three kinds of gap and the preview are one form." },
} as const satisfies Item;
