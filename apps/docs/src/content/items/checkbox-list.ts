import type {
  CheckboxListAllOwnProps,
  CheckboxListItemOwnProps,
  CheckboxListNoneOwnProps,
  CheckboxListOtherOwnProps,
  CheckboxListOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CheckboxListOwnProps> = {
  options: {
    type: "readonly CheckboxListOption[]",
    description:
      "The options, as { value, label, description?, disabled? }, for a list that the component writes. Without them, put CheckboxListItem inside.",
  },
  all: {
    type: "ReactNode",
    description:
      "With options: the label of a checkbox on top that ticks all of them. Without it there is none.",
  },
  value: {
    type: "readonly string[]",
    description: "The ticked values. Use with onValueChange to control them.",
  },
  defaultValue: {
    type: "readonly string[]",
    default: "[]",
    description: "What is ticked at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description: "Runs with all ticked values. details.cancel() leaves everything as it was.",
  },
  name: { type: "string", description: "The name in the form's data. A Field's name wins." },
  min: {
    type: "number",
    default: "0",
    description:
      "The fewest to tick, checked when the form is sent. CheckboxListNone is an answer too.",
  },
  max: {
    type: "number",
    description:
      "The most that can be ticked. The others are disabled then, and the line below says why.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until something is ticked.",
  },
  columns: {
    type: "1 | 2 | 3",
    default: "1",
    description:
      "The most columns. They fill downwards, and there are fewer where 10rem each don't fit.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Rows of 28, 32 or 40px." },
  limit: {
    type: "number",
    description:
      "With options: how many show at first. Ticked ones always do, and a button brings the rest.",
  },
  search: {
    type: "boolean",
    description: "With options: a field above the list to search it. Default: from 20 options on.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the whole list out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows what was ticked. It can be focused and is submitted, but not changed.",
  },
  labels: {
    type: "Partial<CheckboxListLabels>",
    description:
      "The words, for another language: hint, tooFew, more, allShown, ticked, search, found, noMatch and empty.",
  },
  children: {
    type: "ReactNode",
    description:
      "With options, what comes after them, such as CheckboxListNone. Without, the whole list.",
  },
};

const itemProps: PropDocs<CheckboxListItemOwnProps> = {
  value: { type: "string", description: "Required. What is submitted when it is ticked." },
  label: { type: "ReactNode", description: "Required. Its text." },
  description: { type: "ReactNode", description: "A line below the text." },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
};

const allProps: PropDocs<CheckboxListAllOwnProps> = {
  label: { type: "ReactNode", description: "Required. What it ticks, such as All branches." },
};

const noneProps: PropDocs<CheckboxListNoneOwnProps> = {
  value: { type: "string", default: '"none"', description: "What is submitted when it is ticked." },
  label: { type: "ReactNode", default: '"None of these"', description: "Its text." },
  separator: {
    type: "ReactNode",
    default: '"or"',
    description: "The word above it. null leaves it out.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
};

const otherProps: PropDocs<CheckboxListOtherOwnProps> = {
  value: {
    type: "string",
    default: '"other"',
    description: "What is submitted when it is ticked.",
  },
  label: { type: "ReactNode", default: '"Other"', description: "Its text." },
  inputLabel: {
    type: "ReactNode",
    default: '"Please say which"',
    description: "The label of the text field that opens below it.",
  },
  inputName: {
    type: "string",
    description: "The name of the text in the form's data. It is sent only while Other is ticked.",
  },
  inputRequired: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until something is written, while Other is ticked.",
  },
  text: { type: "string", description: "The text. Use with onTextChange to control it." },
  defaultText: {
    type: "string",
    default: '""',
    description: "The text at the start, and after a form's reset.",
  },
  onTextChange: { type: "(text) => void", description: "Runs at each change of the text." },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
};

export default {
  kind: "component",
  id: "checkbox-list",
  title: "Checkbox List",
  description: "Checkboxes with select all, none of these, a limit and more on demand.",
  category: "forms",
  keywords: ["select all", "checkbox group", "multiple choice", "none of the above", "survey"],
  imports: ["CheckboxList", "CheckboxListNone"],
  usage:
    '<CheckboxList\n  aria-label="Branches"\n  name="branches"\n  all="All branches"\n  options={[\n    { value: "harbour", label: "Harbour Street" },\n    { value: "market", label: "Market Hall" },\n  ]}\n>\n  <CheckboxListNone />\n</CheckboxList>',
  examples: [
    "checkbox-list-all",
    "checkbox-list-none",
    "checkbox-list-other",
    "checkbox-list-limit",
    "checkbox-list-long",
    "checkbox-list-parts",
  ],
  exampleTitles: {
    "checkbox-list-all": "All branches",
    "checkbox-list-none": "Or none of these",
    "checkbox-list-other": "Another answer",
    "checkbox-list-limit": "Two or three",
    "checkbox-list-long": "Thirty options with a search",
    "checkbox-list-parts": "Parts of your own",
  },
  notes: [
    {
      id: "form",
      title: "In a form",
      text: "Each ticked value is sent under the name, and `onFormSubmit` of Form gives a list. An option that a search or `limit` hides is still sent once it is ticked. One that is disabled isn't, ticked or not, as in any form: add it on the server. None of these arrives as its own value, `none`, and never beside another. The text of Other has a name of its own, `inputName`, and is sent only while Other is ticked.",
    },
    {
      id: "errors",
      title: "Too few",
      text: "`min` and `required` need a Form or a plain form around them, and are checked when it is sent. Put an empty FieldError in the Field: it shows the message for `min`, which `labels.tooFew` writes, and the browser's own for `required`. When a search has left nothing to tick, it is emptied then, so that the options are back.",
    },
    {
      id: "which",
      title: "The list or something else",
      text: "For two or three checkboxes with nothing around them, Checkbox and CheckboxGroup will do. For one answer take RadioGroup, for short options ChoiceChips, and for hundreds of options a Combobox with `multiple`.",
    },
  ],
  props: [
    {
      component: "CheckboxList",
      rows: ownProps,
      inherits: {
        text: "This and every part also take any div attribute, a part for its row. What it is made of:",
        label: "Base UI Checkbox Group",
        href: "https://base-ui.com/react/components/checkbox-group",
      },
    },
    { component: "CheckboxListAll", rows: allProps },
    { component: "CheckboxListItem", rows: itemProps },
    { component: "CheckboxListNone", rows: noneProps },
    { component: "CheckboxListOther", rows: otherProps },
  ],
  size: {
    limit: 4_200,
    why: "Five parts, with All, none of these and Other that know each other, the search, the limits and the check for too few.",
  },
  variants: {
    axes: {
      columns: ["1", "2", "3"],
      size: ["sm", "md", "lg"],
      extras: ["none", "all", "none of these", "other", "search"],
      state: ["default", "partly ticked", "at the limit", "invalid", "disabled"],
    },
    except: [
      {
        when: { extras: ["search", "other"], columns: ["2", "3"] },
        why: "Both are as wide as the list, whatever its columns.",
      },
      {
        when: { extras: ["all"], state: ["at the limit"] },
        why: "All can't be used where it would tick more than the limit.",
      },
      {
        when: { columns: ["2", "3"], size: ["sm", "lg"] },
        why: "The size changes the rows, not the columns.",
      },
      {
        when: { size: ["sm", "lg"], state: ["at the limit", "invalid", "disabled"] },
        why: "Drawn in the middle size.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the next checkbox, the search or the button for the rest." },
    { keys: "Space", action: "Ticks the checkbox, or takes the tick off." },
    { keys: "Escape", action: "In the search: empties it." },
  ],
  accessibility:
    "A group of real checkboxes. Name it with FieldLabel, or with `aria-label`. The limit is part of the group's description from the start, and is spoken once it is reached. All says that it is mixed while only some are ticked, names the checkboxes that it controls, and speaks how many are ticked after it was used. During a search it is called All 4 shown, as it leaves the others alone. The button for the rest moves the focus to the first option that it brings, and ticking Other moves it into the text field.",
  variables: [
    {
      name: "--glowyx-checkbox-list-pad",
      default: "0.375rem",
      description: "The space over and under each row.",
      part: "checkbox-list-label",
    },
  ],
} as const satisfies Item;
