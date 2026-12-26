import type {
  ComboboxContentProps,
  MultiSelectChipOwnProps,
  MultiSelectFieldOwnProps,
  MultiSelectListOwnProps,
  MultiSelectOwnProps,
  MultiSelectProps,
  MultiSelectSelectAllOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi, everyPropOf } from "../shared/parts.ts";
import { collisionPaddingRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps = {
  items: {
    type: "Item[] | { label: string; items: Item[] }[]",
    description: "The options, or groups of them.",
  },
  value: {
    type: "Item[]",
    description:
      "What is chosen, in the order of the chips. One that isn't among items shows as well.",
  },
  defaultValue: {
    type: "Item[]",
    default: "[]",
    description: "What is chosen to begin with, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: Item[], details: MultiSelectDetails) => void",
    description: "Called with all that is chosen. details.cancel() refuses the change.",
  },
  max: {
    type: "number",
    description:
      "How many can be chosen at most. The other options are then disabled, and the list says why.",
  },
  creatable: {
    type: "boolean",
    default: "false",
    description: "Offers to add what was typed when no option has that name.",
  },
  onCreate: {
    type: "(text: string) => Item | Promise<Item>",
    description:
      "Makes the new item. When it fails, the text stays and people can try again. By default the text itself is the item.",
  },
  isItemDisabled: {
    type: "(item: Item) => boolean",
    description: "Which options can't be chosen. By default those with disabled: true.",
  },
  filter: {
    type: "((item: Item, text: string) => boolean) | null",
    description:
      "Whether an option fits what was typed. By default its label has the text in it. null shows all, for items that your server has filtered.",
  },
  virtualized: {
    type: "boolean",
    default: "false",
    description: "Draws only the rows in view, for thousands of options. Not for groups.",
  },
  labels: {
    type: "Partial<MultiSelectLabels>",
    description:
      "The words: open and clear are text; remove, count, list, more, chosen, added, removed, full, create, creating and createFailed are functions.",
  },
  itemToStringLabel: {
    type: "(item: Item) => string",
    description:
      "The text of an object, for its chip and for what typing is matched with. Not needed for { value, label }.",
  },
  itemToStringValue: {
    type: "(item: Item) => string",
    description: "What a form submits for an object. Not needed for { value, label }.",
  },
  isItemEqualToValue: {
    type: "(item: Item, value: Item) => boolean",
    description:
      "Whether two are the same. By default an object must be the very same one, so pass this when the value comes from elsewhere than items.",
  },
  onInputValueChange: {
    type: "(text: string, details) => void",
    description: "Called with what is typed, to load options from a server.",
  },
  name: {
    type: "string",
    description: "The name in a form, which gets one entry for each chosen item.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether something must be chosen before a form is submitted.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether the choice is fixed. The list still opens, and a form submits it.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether the whole control is unavailable. A form leaves it out.",
  },
} satisfies PropDocs<MultiSelectOwnProps> & Partial<PropDocs<MultiSelectProps>>;

const fieldProps: PropDocs<MultiSelectFieldOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height with one row, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  placeholder: { type: "string", description: "Shows while nothing is chosen." },
  display: {
    type: '"chips" | "count" | "text"',
    default: '"chips"',
    description:
      'What is chosen as chips, as a number ("3 chosen"), or as a line of text that is cut at the end.',
  },
  maxChips: {
    type: 'number | "auto"',
    description:
      'The most chips that show. The rest are behind a button, as "+3". "auto" keeps one row, with as many as fit. By default all show and the field grows.',
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that removes all.",
  },
  children: {
    type: "(item: Item) => ReactNode",
    description: "Draws a chip of your own: return a MultiSelectChip.",
  },
};

const chipProps: PropDocs<MultiSelectChipOwnProps> = {
  tone: {
    type: '"default" | "primary"',
    default: '"default"',
    description: "primary is a tint, for one that stands out from the rest.",
  },
  media: {
    type: "ReactNode",
    description: "What stands before the text: an icon, a small picture or a dot.",
  },
  children: { type: "ReactNode", description: "Its text. By default the item's label." },
};

const contentProps = {
  side: sideRow("the list", "the field"),
  sideOffset: { ...sideOffsetRow("the list", "the field"), default: "6" },
  collisionPadding: collisionPaddingRow("the list"),
  container: containerRow("the list"),
} satisfies Partial<PropDocs<ComboboxContentProps>>;

const listProps: PropDocs<MultiSelectListOwnProps> = {
  children: {
    type: "(item, index: number) => ReactNode",
    description:
      "Draws an option, or a group when items are groups. By default a MultiSelectItem with its label.",
  },
};

const allProps: PropDocs<MultiSelectSelectAllOwnProps> = {
  label: { type: "string", default: '"Select all"', description: "The text of the row." },
};

export default {
  kind: "component",
  id: "multi-select",
  title: "Multi Select",
  description: "Chooses several options from a list and shows them as chips in the field.",
  category: "forms",
  keywords: [
    "multiselect",
    "multiple select",
    "chips",
    "tags",
    "tokens",
    "combobox multiple",
    "creatable",
    "select all",
  ],
  imports: ["Field", "FieldLabel", "MultiSelect", "MultiSelectContent", "MultiSelectField"],
  usage:
    'const teams = ["Design", "Finance", "Legal", "Support"];\n\nexport function Teams() {\n  return (\n    <Field>\n      <FieldLabel>Teams</FieldLabel>\n      <MultiSelect items={teams} name="team">\n        <MultiSelectField placeholder="e.g. Legal" />\n        <MultiSelectContent />\n      </MultiSelect>\n    </Field>\n  );\n}',
  examples: [
    "multi-select-basic",
    "multi-select-one-row",
    "multi-select-create",
    "multi-select-people",
    "multi-select-groups",
    "multi-select-limit",
  ],
  exampleTitles: {
    "multi-select-one-row": "One row, for a filter bar",
    "multi-select-create": "Adding a new one",
    "multi-select-people": "People with pictures",
    "multi-select-groups": "Groups, and all at once",
    "multi-select-limit": "Three at most",
  },
  notes: [
    {
      id: "order",
      title: "Where chosen options stand",
      text: "While the list is open nothing changes its place, so the next press can't hit another option. The next time it opens, those that are chosen stand first. The typed text stays in the field after a choice, marked, so that the next word replaces it.",
    },
    {
      id: "objects",
      title: "Objects as options",
      text: "Objects of the form `{ value, label }` work as they are. For any other, pass `itemToStringLabel` and `itemToStringValue`, and name the type: `<MultiSelect<Person> items={people}>`.",
    },
    {
      id: "select-all",
      title: "Choosing all",
      text: "`MultiSelectSelectAll` stands at the end of the list and stays in view there. At the top, Enter after typing would take it instead of the first match. It chooses what the filter shows, leaves out what is disabled, and doesn't touch what the filter hides.",
    },
    {
      id: "server",
      title: "Options from a server",
      text: "Pass `filter={null}`, load in `onInputValueChange`, and say what goes on in `MultiSelectStatus`. The hook useAsyncOptions does the waiting and gives you that line:",
      code: 'const cities = useAsyncOptions({ load: searchCities });\n\n<MultiSelect\n  items={cities.items}\n  filter={null}\n  isItemEqualToValue={(a, b) => a.id === b.id}\n  onInputValueChange={cities.setQuery}\n  onOpenChange={cities.onOpenChange}\n>\n  <MultiSelectField aria-label="Cities" />\n  <MultiSelectContent>\n    <MultiSelectStatus>{cities.statusText}</MultiSelectStatus>\n    <MultiSelectList />\n  </MultiSelectContent>\n</MultiSelect>',
    },
  ],
  props: [
    {
      component: "MultiSelect",
      rows: rootProps,
      inherits: everyPropOf("combobox", "Base UI Combobox"),
    },
    {
      component: "MultiSelectField",
      rows: fieldProps,
      inherits: {
        text: "Every other prop goes to the input; className styles the frame. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
    { component: "MultiSelectChip", rows: chipProps },
    { component: "MultiSelectContent", rows: contentProps },
    { component: "MultiSelectList", rows: listProps },
    { component: "MultiSelectSelectAll", rows: allProps },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      display: ["chips", "count", "text"],
      overflow: ["grows", "one row"],
      state: ["default", "filled", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { overflow: ["one row"], display: ["count", "text"] },
        why: "A number and a line of text always keep one row.",
      },
      {
        when: { state: ["default"], display: ["count", "text"] },
        why: "With nothing chosen, all displays look the same.",
      },
      {
        when: { state: ["default"], overflow: ["one row"] },
        why: "Without chips nothing can grow.",
      },
    ],
  },
  keyboard: [
    { keys: "Typing", action: "Filters the options. One with exactly that name comes first." },
    { keys: "Arrow Down or Arrow Up", action: "Opens the list and moves between options." },
    { keys: "Enter", action: "Chooses the highlighted option or removes it. The list stays open." },
    {
      keys: "Arrow Left at the start of the input",
      action: "Goes to the last chip, and on to those before it. Right to left, it is Arrow Right.",
    },
    {
      keys: "Backspace in the empty input",
      action: "Marks the last chip. Pressed again, it removes it.",
    },
    {
      keys: "Backspace, Delete or Enter on a chip",
      action: "Removes it. The focus goes to its neighbour, or to the input after the last one.",
    },
    { keys: "Escape", action: "Closes the list. It never removes what is chosen." },
  ],
  accessibility:
    "It is a combobox with a list in which several options can be chosen. Every change is spoken with the count, as in “Berlin removed, 2 chosen”, and the field is described by all that is chosen. The button for the chips that don't fit has their names. Only the buttons of the chips take the focus, and Tab goes past them: they are reached with the arrow keys. Give the field a FieldLabel or an aria-label.",
  motion:
    "The list fades and grows in as every popup does; with reduced motion it appears at once.",
  size: {
    limit: 7_000,
    why: "A combobox with chips that are measured, new items, a limit and a list that draws only what is in view.",
  },
  variables: [
    {
      name: "--glowyx-multi-select-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner of the field.",
      part: "multi-select-frame",
    },
  ],
} as const satisfies Item;
