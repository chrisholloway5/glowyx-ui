import type {
  ComboboxSearchOwnProps,
  ComboboxTriggerOwnProps,
  ComboboxValueOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, classNameRow, everyPropOf, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const triggerProps: PropDocs<ComboboxTriggerOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Select's and Input's: 32, 40 or 44px.",
  },
  variant: {
    type: '"outline" | "soft" | "plain"',
    default: '"outline"',
    description:
      "A border, a soft fill, or neither until it has the focus. A FieldVariantProvider sets it for a whole form.",
  },
  placeholder: {
    type: "ReactNode",
    description:
      "Shows while nothing is chosen. Screen readers read it as a hint, not as the value.",
  },
  icon: { type: "ReactNode", description: "An icon before the value. It isn't read." },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the choice, or all of them with multiple.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear selection"',
    description: "The accessible name of the clear button.",
  },
};

const valueProps: PropDocs<ComboboxValueOwnProps> = {
  children: {
    type: "ReactNode | ((value) => ReactNode)",
    default: "the label of the item",
    description:
      "Draws the value, or the list of them with multiple. A function isn't called while nothing is chosen.",
  },
};

const searchProps: PropDocs<ComboboxSearchOwnProps> & Record<"placeholder", PropRow> = {
  placeholder: {
    type: "string",
    default: '"Search"',
    description: "Says what can be found. Outside a Field it also names the search.",
  },
  resultsLabel: {
    type: "(count: number) => string",
    default: '(count) => count + " results"',
    description:
      'What screen readers hear once people stop typing. Return "" to say nothing. ComboboxEmpty speaks when there are none.',
  },
};

export default {
  kind: "component",
  id: "searchable-select",
  title: "Searchable Select",
  description:
    "A select whose popup has a search field: looks like a button, finds like a combobox.",
  category: "forms",
  keywords: [
    "select with search",
    "filter select",
    "combobox trigger",
    "autocomplete",
    "assignee picker",
    "command",
  ],
  needs: ["combobox"],
  imports: [
    "Combobox",
    "ComboboxContent",
    "ComboboxEmpty",
    "ComboboxItem",
    "ComboboxList",
    "ComboboxSearch",
    "ComboboxTrigger",
    "Field",
    "FieldLabel",
  ],
  clientUsage: true,
  usage:
    'const projects = ["Data export", "Invoicing", "Website"];\n\nexport function ProjectSelect() {\n  return (\n    <Field>\n      <FieldLabel>Project</FieldLabel>\n      <Combobox items={projects} name="project">\n        <ComboboxTrigger placeholder="Choose a project" />\n        <ComboboxContent>\n          <ComboboxSearch placeholder="Find a project" />\n          <ComboboxEmpty>No project found.</ComboboxEmpty>\n          <ComboboxList>\n            {(project: string) => (\n              <ComboboxItem key={project} value={project}>\n                {project}\n              </ComboboxItem>\n            )}\n          </ComboboxList>\n        </ComboboxContent>\n      </Combobox>\n    </Field>\n  );\n}',
  examples: [
    "searchable-select-basic",
    "searchable-select-people",
    "searchable-select-footer",
    "searchable-select-multiple",
    "searchable-select-button",
  ],
  exampleTitles: {
    "searchable-select-people": "People with pictures",
    "searchable-select-footer": "Make a new one",
    "searchable-select-multiple": "Several values",
    "searchable-select-button": "A small button as the trigger",
  },
  notes: [
    {
      id: "which",
      title: "Which one to take",
      text: "Take Select for up to about ten options. Take this one when the list is longer, or may become so. Take Combobox with its text field when people know the word they want and would type it at once.",
    },
    {
      id: "parts",
      title: "Parts of Combobox",
      text: "These are four more parts for Combobox. `ComboboxTrigger` stands where `ComboboxInput` would, and `ComboboxSearch` is the first thing in ComboboxContent. All that Combobox can do holds here too: groups, objects as options, `multiple`, `name`, `required`, `readOnly` and `limit` for long lists.",
    },
    {
      id: "value",
      title: "How the value looks",
      text: "The trigger shows the label of what is chosen, also when it is no longer among the items. To draw it in another way, put a `ComboboxValue` with a function in it. Words beside a picture go in a `<span>`, so that a long name ends in dots. Several values are best shown as a number: names beside each other are soon cut off.",
      code: '<ComboboxTrigger placeholder="Any label">\n  <ComboboxValue>{(chosen: string[]) => chosen.length + " labels"}</ComboboxValue>\n</ComboboxTrigger>',
    },
    {
      id: "another-button",
      title: "Another button as the trigger",
      text: "With `render`, the trigger is only that button: `size`, `variant`, `icon` and `showClear` do nothing. Give it an `aria-label`, since its text is the value.",
      code: '<ComboboxTrigger aria-label="City" render={<Button variant="outline" size="sm" />}>\n  <ComboboxValue />\n</ComboboxTrigger>',
    },
    {
      id: "footer",
      title: "Below the list",
      text: "`ComboboxFooter` stays in view while the list scrolls. A button in it doesn't close the popup by itself: keep `open` yourself, as the example does. To use what was typed, keep it with `onInputValueChange`.",
    },
    {
      id: "touch",
      title: "On a phone",
      text: "Opened with a finger, the list shows first and the keyboard stays away until people tap the search. To bring it up at once, pass the input as `initialFocus`.",
      code: "<ComboboxContent initialFocus={search}>\n  <ComboboxSearch ref={search} />",
    },
  ],
  props: [
    {
      component: "ComboboxTrigger",
      rows: {
        ...triggerProps,
        render: renderRow,
        className: {
          ...classNameRow,
          description: "Classes for the frame, added after its own. A width goes here.",
        },
      },
      inherits: {
        text: "Every other prop goes to the button. More on it in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
    { component: "ComboboxValue", rows: valueProps },
    {
      component: "ComboboxSearch",
      rows: {
        ...searchProps,
        className: { ...classNameRow, description: "Classes for the row, added after its own." },
      },
      inherits: everyPropOf("combobox", "Base UI Combobox's Input"),
    },
    { component: "ComboboxFooter", rows: { className: classNameRow } },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      content: ["text", "icon and text", "picture and text"],
      state: ["default", "placeholder", "open", "empty", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { state: ["open", "empty"], variant: ["soft", "plain"] },
        why: "The popup is the same for every look.",
      },
      {
        when: { state: ["open", "empty"], size: ["sm", "lg"] },
        why: "The popup is the same at every size.",
      },
      {
        when: { state: ["open", "empty"], content: ["icon and text", "picture and text"] },
        why: "The popup is the same whatever the trigger holds.",
      },
      {
        when: { state: ["placeholder"], content: ["picture and text"] },
        why: "Without a value there is no picture.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space, Down Arrow or Up Arrow", action: "Opens the list." },
    { keys: "A letter or digit", action: "Opens the list and starts the search with it." },
    { keys: "Down Arrow or Up Arrow in the search", action: "Moves between options." },
    {
      keys: "Down Arrow on the last option",
      action: "Goes on into the footer, if there is one. Up Arrow comes back.",
    },
    {
      keys: "Enter in the search",
      action: "Chooses the highlighted option. It never sends the form.",
    },
    { keys: "Escape", action: "Closes the list. The focus goes back to the trigger." },
  ],
  accessibility:
    "The trigger has the role `combobox`, whose text is the value, so give it a name: a FieldLabel, or `aria-label`. The search is a combobox of its own in a dialog, and keeps the focus while the arrow keys move. Always put a ComboboxEmpty in the popup, so that people hear when nothing matches. Buttons belong in ComboboxFooter and not in the list, since an option can't hold one.",
  motion:
    "The popup fades and scales in over 150 ms; with reduced motion it appears at once. It keeps the width it opened with while the list gets shorter.",
} as const satisfies Item;
