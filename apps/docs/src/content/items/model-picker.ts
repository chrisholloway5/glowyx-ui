import type {
  ModelPickerEffortOwnProps,
  ModelPickerGroupOwnProps,
  ModelPickerItemOwnProps,
  ModelPickerLabels,
  ModelPickerLevel,
  ModelPickerListOwnProps,
  ModelPickerModel,
  ModelPickerOwnProps,
  ModelPickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerProps: PropDocs<ModelPickerOwnProps> = {
  models: {
    type: "ModelPickerModel[]",
    required: true,
    description: "The models to choose from, in your order. See ModelPickerModel below.",
  },
  value: {
    type: "string | null",
    description:
      "The id of the chosen model, when you keep it yourself. null for none. One that isn't among the models is shown with a warning.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string, model: ModelPickerModel) => void",
    description: "Called when somebody chooses.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the models are on their way. While there are none, three grey rows show.",
  },
  showSearch: {
    type: "boolean",
    default: "true from eight models up",
    description: "Whether the search can be seen. Typing searches without it too.",
  },
  labels: {
    type: "Partial<ModelPickerLabels>",
    description: "The words it writes itself, for another language.",
  },
  locale: {
    type: "string",
    default: "the reader's own",
    description: "The language of numbers, such as how much a model holds.",
  },
  children: {
    type: "ReactNode",
    description: "The parts. Without them it draws a trigger and a list with all models.",
  },
};

const triggerProps: PropDocs<ModelPickerTriggerOwnProps> = {
  variant: { type: '"ghost" | "outline"', default: '"ghost"', description: "The look." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"sm"',
    description: "The height, as Button's. The small one fits the toolbar of a Prompt Input.",
  },
  iconOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the mark alone. The name stays for screen readers.",
  },
};

const listProps: PropDocs<ModelPickerListOwnProps> = {
  children: {
    type: "(group: { label, models }) => ReactNode",
    default: "a ModelPickerGroup",
    description: "Draws a group of those that match.",
  },
};

const groupProps: PropDocs<ModelPickerGroupOwnProps> = {
  group: {
    type: "{ label, models }",
    required: true,
    description: "What the function in ModelPickerList is given.",
  },
  children: {
    type: "(model: ModelPickerModel) => ReactNode",
    default: "a ModelPickerItem",
    description: "Draws a model.",
  },
};

const itemProps: PropDocs<ModelPickerItemOwnProps> = {
  model: { type: "ModelPickerModel", required: true, description: "The model it stands for." },
  children: { type: "ReactNode", description: "What stands below its description." },
};

const effortProps: PropDocs<ModelPickerEffortOwnProps> = {
  levels: {
    type: "ModelPickerLevel[] | ((model) => ModelPickerLevel[] | undefined)",
    required: true,
    description:
      "How hard a model can think, the least first, or a function that says so for each. The row goes where there are none.",
  },
  value: { type: "string", description: "The chosen level, when you keep it yourself." },
  defaultValue: { type: "string", description: "The level it starts with." },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called when somebody chooses. The list stays open.",
  },
  label: { type: "string", default: '"Effort"', description: "The name of the row." },
};

const model: PropDocs<ModelPickerModel> = {
  id: {
    type: "string",
    required: true,
    description: "What your service calls it. It is the value, and what a form gets.",
  },
  name: { type: "string", required: true, description: "What people call it." },
  group: {
    type: "string",
    description: "The heading it stands under. Models without one come first.",
  },
  description: { type: "string", description: "What it is good at, in a line." },
  tags: {
    type: "string[]",
    description: "Short words beside the name, such as Fast. The search finds them too.",
  },
  mark: {
    type: "ReactNode",
    default: "letters from the name",
    description: "A drawing for its mark, such as a logo you may use.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It stays in the list and can't be chosen.",
  },
  disabledReason: {
    type: "string",
    description: "Why it can't be chosen, in words, such as Needs the Team plan.",
  },
  contextSize: {
    type: "number",
    description: "How many tokens it can hold at once. Shown as 200K context.",
  },
};

const level: PropDocs<ModelPickerLevel> = {
  value: { type: "string", required: true, description: "What onValueChange is given." },
  label: { type: "string", required: true, description: "The word in the row." },
  description: {
    type: "string",
    description: "What it means, in a line. That of the chosen one shows below the row.",
  },
};

const labels: PropDocs<ModelPickerLabels> = {
  title: { type: "string", default: '"Model"', description: "The name of the list." },
  trigger: {
    type: "(model: string) => string",
    default: '"Model: Nova 3"',
    description: "The button's name for screen readers.",
  },
  placeholder: {
    type: "string",
    default: '"Choose a model"',
    description: "On the button while nothing is chosen.",
  },
  withdrawn: {
    type: "(id: string) => string",
    default: '"nova-2 is no longer available"',
    description: "Where the chosen model isn't in the list.",
  },
  search: { type: "string", default: '"Search models"', description: "In the search." },
  results: {
    type: "(count: number) => string",
    default: '"3 models"',
    description: "Said by screen readers after a search.",
  },
  noResults: { type: "string", default: '"No model matches."', description: "After a search." },
  empty: {
    type: "string",
    default: '"There are no models."',
    description: "Where the list is empty.",
  },
  loading: {
    type: "string",
    default: '"Loading models"',
    description: "On the button and in the list while models are on their way.",
  },
  context: {
    type: "(tokens: string) => string",
    default: '"200K context"',
    description: "How much a model holds.",
  },
};

export default {
  kind: "component",
  id: "model-picker",
  title: "Model Picker",
  description:
    "Chooses the model that answers, with what each is good at and how hard it should think.",
  category: "ai",
  keywords: ["llm", "model select", "ai model", "reasoning effort", "chat", "combobox"],
  imports: ["ModelPicker"],
  usage:
    '<ModelPicker\n  models={[\n    { id: "nova-3", name: "Nova 3", description: "For most questions" },\n    { id: "atlas", name: "Atlas", description: "Long documents and tables" },\n  ]}\n  defaultValue="nova-3"\n/>',
  examples: [
    "model-picker-basic",
    "model-picker-groups",
    "model-picker-effort",
    "model-picker-unavailable",
    "model-picker-in-a-form",
  ],
  exampleTitles: {
    "model-picker-basic": "In a prompt",
    "model-picker-groups": "Many models",
    "model-picker-effort": "How hard to think",
    "model-picker-unavailable": "Models that can't be used",
    "model-picker-in-a-form": "In a form",
  },
  picture: { press: "Model: Nova 3", window: 800 },
  notes: [
    {
      id: "gone",
      title: "A model that is gone",
      text: "A value that isn't among the models stays: the button shows its id with a warning, and the list says that it is no longer available. No other model takes its place without a word, since answers from another model can differ, and cost more. While `loading` is set nothing is called gone.",
    },
    {
      id: "parts",
      title: "Its parts",
      text: "Without children it draws a trigger and a list with all models. Give it the parts to change the button, or to add a row such as the effort. A ModelPickerSearch has to be among the children of ModelPickerContent, also with few models: the arrow keys work through it. With fewer than eight it can't be seen.",
      code: '<ModelPicker models={models} defaultValue="nova-3">\n  <ModelPickerTrigger variant="outline" />\n  <ModelPickerContent>\n    <ModelPickerSearch />\n    <ModelPickerList />\n    <ModelPickerEffort levels={levels} defaultValue="medium" />\n  </ModelPickerContent>\n</ModelPicker>',
    },
    {
      id: "effort-in-a-form",
      title: "The effort in a form",
      text: "A form gets the model, under `name`. The effort isn't sent with it, since its row is only on the page while the list is open. Keep its value yourself and send it along.",
    },
  ],
  props: [
    {
      component: "ModelPicker",
      rows: pickerProps,
      inherits: {
        text: "Also takes open, defaultOpen, onOpenChange, name, form, required, disabled and readOnly, as Combobox does. See",
        label: "Combobox",
        href: "/docs/components/combobox/",
      },
    },
    { component: "ModelPickerModel", rows: model },
    {
      component: "ModelPickerTrigger",
      rows: triggerProps,
      inherits: {
        text: "Every other prop goes to the button. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    {
      component: "ModelPickerContent",
      rows: { render: renderRow, className: classNameRow },
      inherits: everyPropOf("combobox", "Base UI Combobox's Popup"),
    },
    {
      component: "ModelPickerSearch",
      rows: { className: { ...classNameRow, description: "Classes for the row of the search." } },
      inherits: {
        text: "Takes the props of ComboboxSearch. See",
        label: "Searchable Select",
        href: "/docs/components/searchable-select/",
      },
    },
    { component: "ModelPickerList", rows: listProps },
    { component: "ModelPickerGroup", rows: groupProps },
    { component: "ModelPickerItem", rows: itemProps },
    {
      component: "ModelPickerEffort",
      rows: { ...effortProps, className: classNameRow },
    },
    { component: "ModelPickerLevel", rows: level },
    { component: "ModelPickerLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["ghost", "outline"],
      size: ["sm", "md", "lg"],
      state: ["default", "loading", "disabled"],
    },
  },
  size: {
    limit: 4_000,
    why: "The button, the list with its own search, the sheet on a phone and the row for the effort are one control.",
  },
  keyboard: [
    { keys: "Enter, Space, Down Arrow or Up Arrow", action: "Opens the list." },
    { keys: "A letter or digit", action: "Opens the list and starts the search with it." },
    { keys: "Down Arrow or Up Arrow in the list", action: "Goes from model to model." },
    { keys: "Enter in the list", action: "Chooses the model, unless it can't be used." },
    { keys: "Tab", action: "Goes on to the effort, where Left and Right Arrow change it." },
    { keys: "Escape", action: "Closes the list. The focus goes back to the button." },
  ],
  accessibility:
    "The button's name holds the choice, such as Model: Nova 3; in a Field it is the label and the choice. It opens a dialog with a search and a list. What a model is good at, how much it holds and why it can't be used are part of its description, and a model that can't be used is still reached with the arrow keys. How many match is said once people stop typing. The effort is a group of radio buttons below the list, and each says what it means.",
  motion:
    "The list opens as a Combobox does. On a phone it comes up from the lower edge as a sheet. With reduced motion both appear at once.",
  variables: [
    {
      name: "--glowyx-model-picker-list-width",
      default: "20rem",
      description: "How wide the popup is.",
      part: "combobox-content",
    },
    {
      name: "--glowyx-model-picker-list-height",
      default: "26rem",
      description: "The most height of the popup before its list scrolls.",
      part: "combobox-content",
    },
  ],
} as const satisfies Item;
