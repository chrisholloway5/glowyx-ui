import type { ChoiceChipOwnProps, ChoiceChipsMultipleProps, ChoiceChipsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

// ChoiceChipsSingleProps has the same names.
const choiceProps: PropDocs<ChoiceChipsMultipleProps> = {
  multiple: {
    type: "boolean",
    default: "false",
    description: "Whether several can be chosen. The value is then a list.",
  },
  value: {
    type: "string | null, or readonly string[]",
    description:
      "The value of the chosen chip, null for none, or a list with multiple. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "string | null, or readonly string[]",
    description: "What is chosen at the start, and after a form's reset. Default: nothing.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs with the new value, null when the only choice was taken off, or with all values. details.cancel() leaves everything as it was.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "For one choice: lets a press on the chosen chip take it off again.",
  },
  max: {
    type: "number",
    description:
      "With multiple: the most that can be chosen. The other chips are disabled then, and a line below says why.",
  },
};

const ownProps: PropDocs<ChoiceChipsOwnProps> = {
  variant: {
    type: '"outline" | "soft" | "solid"',
    default: '"outline"',
    description: "How a chosen chip stands out: a coloured edge, a tint, or the full colour.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Chips of 28, 32 or 40px." },
  shape: {
    type: '"pill" | "rounded"',
    default: '"pill"',
    description: "Round ends, or soft corners.",
  },
  overflow: {
    type: '"wrap" | "scroll" | "more"',
    default: '"wrap"',
    description:
      "Chips without room go on below, or the row scrolls, or only the first show with a button for the rest.",
  },
  limit: {
    type: "number",
    default: "8",
    description:
      'With overflow="more": how many chips show at first. A chosen one always does. One that would be hidden alone shows as well.',
  },
  name: { type: "string", description: "The name in the form's data. A Field's name wins." },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until something is chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes all chips out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows what was chosen. It can be focused and is submitted, but not changed.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the counts. Default: the visitor's.",
  },
  labels: {
    type: "Partial<ChoiceChipsLabels>",
    description:
      'The words, for another language: more(count) for the button, "12 more", and max(max, chosen) for the line about the most that can be chosen.',
  },
  children: {
    type: "ReactNode",
    description: 'The chips. With overflow="more" they have to be its direct children.',
  },
};

const chipProps: PropDocs<ChoiceChipOwnProps> = {
  value: { type: "string", description: "Required. What is chosen with it." },
  count: {
    type: "number",
    description:
      "How many there are, such as results of a filter. It is read with the name. 0 dims the chip, which still works.",
  },
  icon: {
    type: "ReactNode",
    description: "An icon before the text. The tick takes its place once the chip is chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the chip out of use." },
  children: { type: "ReactNode", description: "The text: one to three words." },
};

export default {
  kind: "component",
  id: "choice-chips",
  title: "Choice Chips",
  description: "Short options as chips to pick one or several, with counts and icons.",
  category: "forms",
  keywords: ["chips", "filter chips", "pills", "radio chips", "checkbox chips", "chip group"],
  imports: ["ChoiceChip", "ChoiceChips"],
  usage:
    '<ChoiceChips aria-label="When should we call?" name="time">\n  <ChoiceChip value="morning">Morning</ChoiceChip>\n  <ChoiceChip value="evening">Evening</ChoiceChip>\n</ChoiceChips>',
  examples: [
    "choice-chips-basic",
    "choice-chips-several",
    "choice-chips-counts",
    "choice-chips-scroll",
    "choice-chips-more",
  ],
  exampleTitles: {
    "choice-chips-several": "At most three, with icons",
    "choice-chips-counts": "Filters above a list",
    "choice-chips-scroll": "One row that scrolls",
    "choice-chips-more": "The first eight of thirty",
  },
  notes: [
    {
      id: "form",
      title: "In a form",
      text: "The chips are real radio buttons and checkboxes, so `name`, `required`, a reset and the errors of a Field work as they do there. Each chosen value is sent under the name. In `onFormSubmit` of Form, chips with `multiple` or `clearable` give a list, which has one value at most with `clearable`.",
    },
    {
      id: "which",
      title: "Chips or something else",
      text: "To switch between two to five views, take SegmentedControl. For options that need a sentence each, take ChoiceCard or a RadioGroup. For values that people type and remove, take tags: a chip here always stays in its place.",
    },
  ],
  props: [
    {
      component: "ChoiceChips",
      rows: { ...choiceProps, ...ownProps },
      inherits: {
        text: "Also takes any div attribute. What it is made of:",
        label: "Base UI Radio Group",
        href: "https://base-ui.com/react/components/radio-group",
      },
    },
    { component: "ChoiceChip", rows: chipProps },
  ],
  size: {
    limit: 3_800,
    why: "One choice and several, three ways to deal with too many chips, and the classes of three looks in three sizes and two shapes.",
  },
  variants: {
    axes: {
      variant: ["outline", "soft", "solid"],
      size: ["sm", "md", "lg"],
      shape: ["pill", "rounded"],
      choice: ["one", "several"],
      overflow: ["wrap", "scroll", "more"],
      state: ["default", "selected", "disabled", "invalid"],
    },
    except: [
      {
        when: {
          overflow: ["scroll", "more"],
          variant: ["soft", "solid"],
        },
        why: "Drawn once for each size, in the outline look.",
      },
      {
        when: { overflow: ["scroll", "more"], shape: ["rounded"] },
        why: "Drawn once for each size.",
      },
      {
        when: { overflow: ["scroll", "more"], state: ["default", "disabled", "invalid"] },
        why: "Drawn once for each size.",
      },
      {
        when: { overflow: ["scroll", "more"], choice: ["several"] },
        why: "Drawn once for each size.",
      },
      {
        when: { variant: ["solid"], state: ["default", "invalid"] },
        why: "Until it is chosen, it looks like outline.",
      },
      {
        when: { choice: ["several"], state: ["default", "invalid"] },
        why: "Until something is chosen, one and several look alike.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "One choice: to the chosen chip, or the first. Several: to each chip." },
    { keys: "Arrow keys", action: "One choice: choose the next chip or the last one." },
    { keys: "Space", action: "Chooses the chip, or with several and clearable takes it off." },
  ],
  accessibility:
    "A radio group for one choice, and a group of checkboxes for several. With `clearable`, one choice is made of checkboxes too, since keys can't take a radio button off. Name the group with FieldLabel, or with `aria-label`. A count is read with the name, as Vegetarian, 12. A tick marks a chosen chip as well as the colour. The button for the rest moves the focus to the first chip that it brings. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys run the wrong way.",
  motion:
    "The tick draws itself in 120 ms while the text makes room for it. A chip keeps its width, so nothing beside it moves. With reduced motion both are instant.",
  variables: [
    {
      name: "--glowyx-choice-chips-radius",
      type: "radius",
      default: "1rem",
      description: "The corner of a chip, whatever its `shape`.",
      part: ["choice-chip", "choice-chips-more"],
    },
    {
      name: "--glowyx-choice-chips-gap",
      default: "0.5rem",
      description: "The space between two chips.",
      part: "choice-chips-row",
    },
    {
      name: "--glowyx-choice-chips-fill",
      type: "color",
      default: "var(--primary)",
      description: "A chosen chip: its edge and its tint, and all of a `solid` one.",
      part: "choice-chip",
    },
  ],
} as const satisfies Item;
