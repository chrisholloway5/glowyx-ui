import type {
  AutocompleteInputProps,
  AutocompleteItemOwnProps,
  AutocompleteOwnProps,
  AutocompleteStatusOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi, everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AutocompleteOwnProps> = {
  value: { type: "string", description: "The text in the field, when you control it." },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The text at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: 'Runs with the text. details.reason is "item-press" when it was chosen.',
  },
  onItemSelect: {
    type: "(item: Item, details) => void",
    description: "Runs with the item somebody chose, for filling in other fields from it.",
  },
  mode: {
    type: '"list" | "both" | "inline" | "none"',
    default: '"list"',
    description:
      "list offers what fits the text. both also completes the word in the field. inline completes and leaves the list as it is, and none only shows the list as it is.",
  },
  autoHighlight: {
    type: 'boolean | "always"',
    default: "false",
    description:
      "Highlights the first suggestion, so that Enter takes it and no longer what was typed. Without effect where mode completes the text.",
  },
  limit: { type: "number", default: "50", description: "The most suggestions to show." },
  openOnInputClick: {
    type: "boolean",
    default: "false",
    description: "Opens the list with a press on the field, before anything is typed.",
  },
  submitOnItemClick: {
    type: "boolean",
    default: "false",
    description: "Submits the form when a suggestion is chosen, as in a search field.",
  },
};

const inputProps = {
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px high." },
  variant: fieldVariantRow,
  icon: { type: "ReactNode", description: "An icon before the text, such as a magnifying glass." },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows that suggestions are on their way.",
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field, while there is text in it.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear"',
    description: "Accessible name of the clear button.",
  },
  statusLabel: {
    type: "(count: number) => string",
    description: 'What a screen reader hears when suggestions come up. Default: "5 suggestions".',
  },
} satisfies Partial<PropDocs<AutocompleteInputProps>>;

const itemProps: PropDocs<AutocompleteItemOwnProps> = {
  highlightMatch: {
    type: "boolean",
    default: "false",
    description:
      "Puts the letters that fit what was typed in semibold. For an item whose child is a text.",
  },
};

const statusProps: PropDocs<AutocompleteStatusOwnProps> = {
  label: {
    type: "(count: number) => string",
    description:
      'Writes the line from the number of suggestions. Default: "5 suggestions", and nothing for none. Children replace it.',
  },
};

export default {
  kind: "component",
  id: "autocomplete",
  title: "Autocomplete",
  description: "A text input that suggests as you type, but accepts anything you write.",
  category: "forms",
  keywords: ["typeahead", "suggestions", "search field", "datalist", "autosuggest", "inline"],
  imports: [
    "Autocomplete",
    "AutocompleteContent",
    "AutocompleteInput",
    "AutocompleteItem",
    "AutocompleteList",
    "Field",
    "FieldLabel",
  ],
  usage:
    'const cities = ["Bergen", "Berlin", "Lisbon"];\n\nexport function CityField() {\n  return (\n    <Field name="city">\n      <FieldLabel>City</FieldLabel>\n      <Autocomplete items={cities}>\n        <AutocompleteInput />\n        <AutocompleteContent>\n          <AutocompleteList>\n            {(city: string) => (\n              <AutocompleteItem key={city} value={city} highlightMatch>\n                {city}\n              </AutocompleteItem>\n            )}\n          </AutocompleteList>\n        </AutocompleteContent>\n      </Autocomplete>\n    </Field>\n  );\n}',
  clientUsage: true,
  examples: [
    "autocomplete-basic",
    "autocomplete-groups",
    "autocomplete-both",
    "autocomplete-fill",
    "autocomplete-remote",
  ],
  picture: { example: "autocomplete-groups" },
  exampleTitles: {
    "autocomplete-groups": "A search with groups",
    "autocomplete-both": "Completing the word",
    "autocomplete-fill": "Filling in other fields",
    "autocomplete-remote": "Suggestions from a server",
  },
  notes: [
    {
      id: "combobox",
      title: "Autocomplete or Combobox",
      text: "The value of an Autocomplete is the text, whatever it says: a city, a search, a job title. When only the items of the list are right, take Combobox, whose value is one of them.",
    },
    {
      id: "nothing-fits",
      title: "When nothing fits",
      text: 'The popup goes away, since the text is fine as it is and an empty box would say otherwise. Put an `AutocompleteEmpty` in it if there is something worth saying, such as "Press Enter to add it".',
    },
    {
      id: "completing",
      title: "Completing the word",
      text: 'With `mode="both"` the first item that begins with the text is written into the field, with the added letters selected: typing on replaces them, Backspace removes them. Enter or leaving the field takes the word, and only then `onValueChange` and `onItemSelect` hear of it. Without `AutocompleteContent` it completes and shows no list.',
    },
    {
      id: "objects",
      title: "Objects as items",
      text: "Items of the form `{ value, label }` write their label. For others pass `itemToStringValue`. `onItemSelect` gives you the very object, also when two have the same name.",
      code: "<Autocomplete\n  items={customers}\n  itemToStringValue={(customer) => customer.name}\n  onItemSelect={(customer) => setStreet(customer.street)}\n>",
    },
    {
      id: "autofill",
      title: "The browser's own suggestions",
      text: "They are off, or two lists would lie on top of each other. Give AutocompleteInput an `autoComplete` where the browser knows better.",
    },
  ],
  props: [
    {
      component: "Autocomplete",
      rows: ownProps,
      inherits: everyPropOf("autocomplete", "Base UI Autocomplete"),
    },
    {
      component: "AutocompleteInput",
      rows: inputProps,
      inherits: {
        text: "Every other prop goes to the input; className styles the frame. More on the input in",
        label: "Base UI Autocomplete",
        href: baseUi("autocomplete"),
      },
    },
    {
      component: "AutocompleteItem",
      rows: itemProps,
      inherits: everyPropOf("autocomplete", "Base UI Autocomplete"),
    },
    {
      component: "AutocompleteStatus",
      rows: statusProps,
      inherits: everyPropOf("autocomplete", "Base UI Autocomplete"),
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft", "plain"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "loading", "invalid", "read-only", "disabled"],
    },
  },
  keyboard: [
    { keys: "Typing", action: "Opens the list as soon as something fits the text." },
    { keys: "Arrow Down or Arrow Up", action: "Opens the list and moves between suggestions." },
    {
      keys: "Enter",
      action: "Chooses the highlighted suggestion. With none, submits the text as it was typed.",
    },
    { keys: "Escape", action: "Closes the list and keeps the text. Pressed again, clears it." },
    { keys: "Tab", action: "Leaves the field with the text that is in it." },
  ],
  accessibility:
    'Name the input with FieldLabel or `aria-label`. The focus stays in it while the arrow keys move through the list, and a screen reader hears how many suggestions there are; `statusLabel` puts that into your language. An `AutocompleteStatus` says it for everybody, or says your own words, such as "Loading". It belongs below the field: a line in the popup isn\'t there before the popup is.',
  motion: "The list fades and scales in over 150 ms; with reduced motion it appears at once.",
  size: {
    limit: 3800,
    why: "Ten parts, and it completes words in the field, which Base UI doesn't do while somebody types.",
  },
  variables: [
    {
      name: "--glowyx-autocomplete-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner of the field.",
      part: "autocomplete-frame",
    },
    {
      name: "--glowyx-autocomplete-list-height",
      default: "19.5rem",
      description: "The most height of the list before it scrolls.",
      part: "autocomplete-content",
    },
  ],
} as const satisfies Item;
