import type { SearchFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const searchFieldProps: PropDocs<SearchFieldOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  value: { type: "string", description: "The text, when you control it." },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The text at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string, details: { reason, event }) => void",
    description:
      'Runs at each change of the text. reason is "input-change", "clear-press" or "escape-key".',
  },
  onSearch: {
    type: "(query: string) => void",
    description:
      'Runs on Enter, and after a pause if delay is set. The text has no spaces around it and never comes twice in a row. An emptied field gives "" at once.',
  },
  delay: {
    type: "number",
    default: "0",
    description:
      "How long people have to stop typing until onSearch runs, in milliseconds. 0 waits for Enter.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows a spinner in place of the magnifier.",
  },
  loadingLabel: {
    type: "string",
    default: '"Searching"',
    description: "What screen readers read for the spinner.",
  },
  shortcut: {
    type: "string",
    description:
      'The keys that bring people here from anywhere on the page, such as "/" or "mod+k". mod is Command on a Mac and Ctrl elsewhere.',
  },
  clearLabel: {
    type: "string",
    default: '"Clear search"',
    description: "The accessible name of the clear button.",
  },
  resultText: {
    type: "string",
    description:
      'What was found, such as "12 results". Screen readers hear it once people stop typing. Show it on the page yourself.',
  },
  className: { type: "string", description: "Styles the frame. rounded-full makes it a pill." },
};

export default {
  kind: "component",
  id: "search-field",
  title: "Search Field",
  description: "A search input with a clear button, a loading state and a shortcut to reach it.",
  category: "forms",
  keywords: ["search input", "search box", "filter", "debounce", "find", "clear", "shortcut"],
  imports: ["SearchField"],
  clientUsage: true,
  usage:
    'export function OrderSearch() {\n  return (\n    <SearchField\n      aria-label="Search orders"\n      delay={300}\n      onSearch={(query) => console.log(query)}\n    />\n  );\n}',
  examples: [
    "search-field-basic",
    "search-field-delayed",
    "search-field-shortcut",
    "search-field-form",
  ],
  exampleTitles: {
    "search-field-basic": "Filter a list",
    "search-field-delayed": "Ask a server",
    "search-field-shortcut": "In a page header",
    "search-field-form": "A form without a script",
  },
  notes: [
    {
      id: "which",
      title: "onValueChange or onSearch",
      text: "Take `onValueChange` to filter what is on the page already, with each key. Take `onSearch` with a `delay` of about 300 to ask a server: it waits for a pause, runs at once on Enter, leaves out a text it has just had, and says nothing while a Japanese or Chinese word is still being composed. An answer can still come late: keep only that of the last question, as the example does.",
    },
    {
      id: "landmark",
      title: "The main search of a page",
      text: 'Put it in a `<search>` element, or in a form with `role="search"`, so that screen readers can jump to it. In a form, Enter also submits, as it does in any input. Without a form it only runs `onSearch`.',
    },
    {
      id: "shortcut",
      title: "Shortcuts",
      text: 'A single sign such as `"/"` does nothing while somebody types in another field. People who speak to their computer can set it off by accident, so let them turn it off: without `shortcut` there is none. If several fields on a page share a shortcut, the first that can be reached takes the focus, so a second one in a hidden menu for phones does no harm.',
    },
    {
      id: "suggestions",
      title: "With suggestions",
      text: "This field opens no list. For texts to choose from while people type, take Autocomplete, and for the actions of an app, Command.",
    },
  ],
  props: [
    {
      component: "SearchField",
      rows: searchFieldProps,
      inherits: {
        text: "Every other prop but type goes to the input, and so does ref. See",
        label: "Input",
        href: "/docs/components/input/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      end: ["no shortcut", "shortcut"],
      state: ["default", "filled", "loading", "disabled", "invalid"],
    },
    except: [
      {
        when: { end: ["shortcut"], state: ["filled"] },
        why: "The clear button takes the place of the shortcut as soon as there is text.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter", action: "Searches at once, and submits a form around it." },
    {
      keys: "Escape",
      action: "Clears the field. In an empty one it closes the dialog or popover around it.",
    },
    { keys: "The shortcut", action: "Moves the focus into the field and selects its text." },
  ],
  accessibility:
    "It is an `input` of type `search`. Name it with a FieldLabel or `aria-label`: a placeholder goes away with the first letter. The shortcut is in `aria-keyshortcuts`, and the drawn key is hidden from screen readers. `resultText` is read about a second after the last key, so that it doesn't cut off the letters. The clear button is there only while there is something to clear, and leaves the focus in the field.",
  motion:
    "The border changes colour over 150 ms and the spinner turns; with reduced motion both stand still.",
  variables: [
    {
      name: "--glowyx-search-field-radius",
      type: "radius",
      default:
        "var(--glowyx-input-group-radius, var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875))))",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
