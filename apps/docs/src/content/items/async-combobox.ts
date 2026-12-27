import type { AsyncComboboxOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<AsyncComboboxOwnProps> = {
  load: {
    type: "({ query, cursor, signal }) => Promise<{ items: Item[]; cursor?: string | null }>",
    required: true,
    description:
      "Asks your server for the options that fit the query, a page at a time. A cursor in the answer says that there are more: it comes with the request for the next page. Reject when it fails.",
  },
  loadItem: {
    type: "(value: string, { signal }) => Item | null | Promise<Item | null>",
    description:
      "Loads the option of a value that no page has brought yet, for its name. Without it, the field shows the value.",
  },
  knownItems: {
    type: "readonly Item[]",
    description:
      "Options that the page has already, such as the chosen one. Their names are there at once. Later ones may be added.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Whether several can be chosen. The field shows them as chips.",
  },
  value: {
    type: "string | null, or readonly string[] with multiple",
    description: "What is chosen, by the text that itemToStringValue gives. null for nothing.",
  },
  defaultValue: {
    type: "string | null, or readonly string[] with multiple",
    description: "What is chosen to begin with, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value, details: AsyncComboboxDetails<Item>) => void",
    description:
      "Called with the new value. The options themselves are in details.items, and details.cancel() refuses the change.",
  },
  itemToStringLabel: {
    type: "(item: Item) => string",
    description: "The text of an option. Not needed for texts and for { value, label }.",
  },
  itemToStringValue: {
    type: "(item: Item) => string",
    description:
      "The value of an option, which has to be its own, such as its id. Not needed for texts and for { value, label }.",
  },
  isItemDisabled: {
    type: "(item: Item) => boolean",
    description: "Which options can't be chosen. By default those with disabled: true.",
  },
  renderItem: {
    type: "(item: Item) => ReactNode",
    description: "Draws what stands in an option's row. By default its text.",
  },
  minLength: {
    type: "number",
    default: "0",
    description:
      "How many letters it takes to search. With 0, a first page loads when the list opens.",
  },
  delay: {
    type: "number",
    default: "250",
    description: "How long the typing has to pause before a request goes out, in milliseconds.",
  },
  cache: {
    type: "boolean",
    default: "true",
    description: "Keeps the answers, by text, for as long as the field is there.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Called with what load or loadItem threw. Without it, that goes to the console. The list says that it failed either way.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  placeholder: { type: "string", description: "What shows while nothing is chosen." },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the choice.",
  },
  labels: {
    type: "Partial<AsyncComboboxLabels>",
    description:
      "The words: open, clear, loading, loadingMore, empty, error and retry are text; results, showing, tooShort, remove, chosen, added and removed are functions.",
  },
  name: {
    type: "string",
    description: "The name in a form, which gets the value, or one entry for each with multiple.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether something must be chosen before the form is submitted.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether the choice is fixed. The list still opens, and a form submits it.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether it is out of use. A form leaves it out.",
  },
  open: { type: "boolean", description: "Whether the list is open. Use with onOpenChange." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the list is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the list opens or closes.",
  },
  container: containerRow("the list"),
};

export default {
  kind: "component",
  id: "async-combobox",
  title: "Async Combobox",
  description: "Finds one or several options on a server, page by page, with all states shown.",
  category: "forms",
  keywords: [
    "remote search",
    "server search",
    "typeahead",
    "infinite scroll",
    "async select",
    "lazy loading",
    "user picker",
    "lookup",
  ],
  imports: ["AsyncCombobox", "Field", "FieldLabel"],
  clientUsage: true,
  usage:
    'interface Customer {\n  id: string;\n  name: string;\n}\n\nexport function CustomerField() {\n  return (\n    <Field>\n      <FieldLabel>Customer</FieldLabel>\n      <AsyncCombobox\n        name="customer"\n        load={async ({ query, cursor, signal }) => {\n          const search = new URLSearchParams({ query, cursor: cursor ?? "" });\n          const answer = await fetch("/api/customers?" + search, { signal });\n          if (!answer.ok) throw new Error("The customers could not be loaded");\n          return answer.json();\n        }}\n        itemToStringLabel={(customer: Customer) => customer.name}\n        itemToStringValue={(customer: Customer) => customer.id}\n      />\n    </Field>\n  );\n}',
  examples: [
    "async-combobox-basic",
    "async-combobox-pages",
    "async-combobox-error",
    "async-combobox-multiple",
    "async-combobox-preselected",
  ],
  picture: { type: "ber" },
  exampleTitles: {
    "async-combobox-pages": "More at the end of the list",
    "async-combobox-error": "When the server fails",
    "async-combobox-multiple": "Several people",
    "async-combobox-preselected": "A value without its name",
  },
  notes: [
    {
      id: "value",
      title: "The value is a text, not the object",
      text: "It is what `itemToStringValue` gives: the id by which your server knows the option, and what a form submits. The object comes along in `details.items`. The field remembers the name of every option that it has loaded, so a chosen one keeps its name when another search has long replaced it.",
    },
    {
      id: "names",
      title: "A value from elsewhere",
      text: "A form that edits something often has only the id. Give the option itself in `knownItems` if the page has it: then the name is in the server's HTML too. Otherwise `loadItem` fetches it, and the field says “Loading” for so long. Without either, or when it isn't found, the field shows the id.",
    },
    {
      id: "enter",
      title: "Old options and a new text",
      text: "While a search runs, the options of the last one stay, so that the list doesn't flash, and a thin line moves along its top. Enter waits then: it never takes an option that belongs to the text before. A press on one of them still counts, since it is what people see.",
    },
    {
      id: "several",
      title: "Several values",
      text: "With `multiple` the value is a list, and TypeScript wants to hear of it: `<AsyncCombobox<Person, true> multiple …>`. What was chosen when the list opened stands first in it, also when it is on none of the pages that have come so far.",
    },
    {
      id: "depends",
      title: "When the question itself changes",
      text: "Answers are kept by what was typed. If `load` also depends on something else, such as a country chosen in another field, give the field that as its `key`: it then starts anew, without the options and the choice of the country before.",
    },
    {
      id: "own",
      title: "Your own composition",
      text: "This is Combobox, Multi Select and useAsyncOptions put together. For a search in the popup, groups, or new options that people add, put those together yourself, with `filter={null}` on the list.",
    },
  ],
  props: [
    {
      component: "AsyncCombobox",
      rows,
      inherits: {
        text: "Every other prop goes to the input; className styles the frame. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      choice: ["single", "multiple"],
      state: [
        "default",
        "chosen",
        "invalid",
        "disabled",
        "read-only",
        "loading",
        "empty",
        "error",
        "loading more",
      ],
    },
    except: [
      {
        when: { state: ["loading", "empty", "error", "loading more"], variant: ["soft", "plain"] },
        why: "The list is the same for every look.",
      },
      {
        when: { state: ["loading", "empty", "error", "loading more"], size: ["sm", "lg"] },
        why: "The list is the same at every size.",
      },
    ],
  },
  keyboard: [
    { keys: "Typing", action: "Opens the list and searches after a short pause." },
    {
      keys: "Arrow Down or Arrow Up",
      action:
        "Opens the list and moves between options. Near the last one, the next page loads; at the last one the highlight waits for it.",
    },
    {
      keys: "Enter",
      action: "Chooses the highlighted option. While a search runs, it does nothing.",
    },
    {
      keys: "Tab or Arrow Down after an error",
      action: "Goes to the button that tries again. Shift+Tab or Arrow Up comes back.",
    },
    { keys: "Tab", action: "Leaves the field. Text that wasn't chosen from the list is cleared." },
    {
      keys: "Escape",
      action:
        "Closes the list. Pressed again, it clears a single choice; with multiple, it leaves the chips alone.",
    },
  ],
  accessibility:
    "It is a combobox with a list. A status in the list says what goes on: “Loading” once a wait lasts longer than 300 ms, then “20 results, more below”, “No results” or “Could not load”. The list is marked as busy meanwhile, and as long as more may come its options say that their number isn't known. Give the field a FieldLabel or an aria-label.",
  motion:
    "The list fades and grows in as every popup does. The line at its top moves only while a search runs; with reduced motion it stands still, and the list appears at once.",
  size: {
    limit: 3_700,
    why: "Combobox, Multi Select and the loading in one, with names that are fetched, every state said and a way to try again.",
  },
} as const satisfies Item;
