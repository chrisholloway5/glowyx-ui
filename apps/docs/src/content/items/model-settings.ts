import type { ModelSettingOwnProps, ModelSettingsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const settingsProps: PropDocs<ModelSettingsOwnProps> = {
  settings: {
    type: "ModelSettingEntry[]",
    description: "What the model can be told, in the order in which it is shown. See below.",
  },
  value: {
    type: "Record<string, unknown>",
    description:
      "Only what was set, by the ids of the settings, when you keep it yourself. What nobody has touched isn't in it.",
  },
  defaultValue: {
    type: "Record<string, unknown>",
    default: "{}",
    description: "What is set at first.",
  },
  onValueChange: {
    type: "(value, { reason }) => void",
    description:
      'Called with what to send. reason is "set", "reset", or "settings" when your value and the settings don\'t fit together, as after a change of model.',
  },
  disabled: { type: "boolean", default: "false", description: "Takes all of them out of use." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Controls of 32 or 40px, and smaller text.",
  },
  layout: {
    type: '"list" | "grid"',
    default: '"list"',
    description: "One below the other, or in two columns from a width of 30rem on.",
  },
  label: {
    type: "string",
    default: '"Model settings"',
    description: "The name of the group, for screen readers.",
  },
  labels: {
    type: "Partial<ModelSettingsLabels>",
    description:
      "The other words, for another language: default, defaultValue, reset, resetAll, held, cleared, addWord, wordsFull, removeWord and removedWord.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "How numbers are written. By default as the visitor's browser does.",
  },
  children: {
    type: "ReactNode",
    description:
      "An arrangement of your own, from ModelSetting and ModelSettingsReset. Without it, all settings are drawn, and the button that sets them back.",
  },
};

const entryRows: Record<string, PropRow> = {
  id: { type: "string", description: "Its name in the value, as the model's API calls it." },
  label: { type: "string", description: "What people read." },
  type: {
    type: '"range" | "number" | "switch" | "choice" | "words"',
    description:
      "A slider with a number field, a number, a switch, a list to choose from, or a list of words.",
  },
  default: {
    type: "number | boolean | string | string[]",
    description:
      "What the model takes when nothing is set. It is shown and marked, and never in the value.",
  },
  min: { type: "number", description: "For range, which needs it, and number." },
  max: {
    type: "number",
    description: "For range, which needs it, and number. For words, how many there can be.",
  },
  step: {
    type: "number",
    default: "1",
    description:
      "For range, the values there are. For number, how far its buttons go: whatever lies between can be typed.",
  },
  options: { type: "{ value: string; label: string }[]", description: "For choice." },
  description: {
    type: "ReactNode",
    description: "What it does, in a sentence below the control.",
  },
  unavailable: {
    type: "ReactNode",
    description:
      "Why it can't be set now. The setting is shown with this reason, and isn't in the value.",
  },
  excludes: {
    type: "string | string[]",
    description:
      "The id of a setting that can't go together with this one. Setting either clears the other, and says so.",
  },
};

const settingProps: PropDocs<ModelSettingOwnProps> = {
  id: {
    type: "string",
    description: "Which of the settings. One that the model doesn't have draws nothing.",
  },
};

export default {
  kind: "component",
  id: "model-settings",
  title: "Model Settings",
  description:
    "Sets how a model answers, such as its randomness and length, and shows what is untouched.",
  category: "ai",
  keywords: ["temperature", "parameters", "model config", "top p", "max tokens", "playground"],
  imports: ["ModelSettings"],
  usage:
    'export function Settings() {\n  return (\n    <ModelSettings\n      settings={[\n        { id: "temperature", label: "Temperature", type: "range", min: 0, max: 2, step: 0.1, default: 1 },\n        { id: "max_tokens", label: "Longest answer", type: "number", min: 1, max: 8192 },\n      ]}\n      onValueChange={(value) => console.log(value)}\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "model-settings-basic",
    "model-settings-popover",
    "model-settings-another-model",
    "model-settings-excluded",
    "model-settings-own-order",
  ],
  exampleTitles: {
    "model-settings-basic": "Four settings, and what is sent",
    "model-settings-popover": "From a button in the prompt",
    "model-settings-another-model": "When the model changes",
    "model-settings-excluded": "Two that can't go together",
    "model-settings-own-order": "An order of your own",
  },
  notes: [
    {
      id: "untouched",
      title: "Set, or at its default",
      text: 'A temperature of 1 that somebody chose and one that nobody has touched are two things: a model\'s default can change. So `value` holds only what was set. The rest shows "Default", with a small mark at its place on the slider. The cross takes the key out of the value again, and so does emptying the number.',
      code: "const body = { model, messages, ...value };",
    },
    {
      id: "models",
      title: "When the model changes",
      text: "Names, limits and defaults are yours to pass, since every model has others. After new `settings`, what they don't have is left out of the value, and a number outside the limits is held within them, with a word about it. `onValueChange` is called with the result. Both come back with the first model, for as long as the component is on the page. When two values meet that exclude each other, the first in the order counts.",
    },
    {
      id: "words",
      title: "Words with line breaks",
      text: "In a setting of the type `words`, Enter adds what was typed. A line break is written `\\n`, a tab `\\t` and a backslash `\\\\`. The value holds the real characters, blanks at the ends included.",
    },
  ],
  props: [
    { component: "ModelSettings", rows: settingsProps, inherits: partsNote },
    { component: "ModelSettingEntry", rows: entryRows },
    { component: "ModelSetting", rows: settingProps },
    {
      component: "ModelSettingsReset",
      rows: {
        children: {
          type: "ReactNode",
          default: '"Reset all"',
          description: "Its words.",
        },
      },
      inherits: {
        text: "Also takes the other props of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      type: ["range", "number", "switch", "choice", "words"],
      state: ["default", "set", "unavailable", "disabled"],
      size: ["sm", "md"],
      layout: ["list", "grid"],
    },
  },
  keyboard: [
    { keys: "Arrow keys", action: "Move a slider or a number by a step, from the default on." },
    { keys: "Home, End", action: "Go to the smallest and the largest value." },
    { keys: "Enter", action: "In a list of words: adds the word. It doesn't send a form." },
    { keys: "Delete, Backspace", action: "On the cross of a word: removes the word." },
  ],
  accessibility:
    'A group with a name. Each setting has a label, and its description stands on the page and belongs to the control. An untouched slider says "Default, 1". The cross is named with its setting, and gives the focus to the control when it goes. That a setting was cleared by another, or a value held within new limits, is written below it and said once. The mark of the default on the slider is a line and not only a colour.',
  motion: "Only what its controls do: a switch slides in 150 ms, at once with reduced motion.",
  size: {
    limit: 5400,
    why: "Five kinds of control that each tell a set value from a default, and the rules for limits, for other models and for settings that exclude each other.",
  },
  variables: [
    {
      name: "--glowyx-model-settings-gap",
      default: "1.25rem",
      description: "The space between two settings.",
      part: "model-settings-body",
    },
  ],
} as const satisfies Item;
