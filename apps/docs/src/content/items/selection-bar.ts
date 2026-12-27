import type {
  SelectionBarActionProps,
  SelectionBarCountProps,
  SelectionBarOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const selectionBarProps: PropDocs<SelectionBarOwnProps> = {
  count: {
    type: "number",
    description: "Required. How many are selected. The bar is there from 1 on.",
  },
  total: { type: "number", description: "How many there are, for onSelectAll." },
  onSelectAll: {
    type: "() => void",
    description:
      "Selects all of them. SelectionBarCount shows its button while fewer than total are selected.",
  },
  onClear: {
    type: "() => void",
    description: "Clears the selection: for SelectionBarClear and the Escape key.",
  },
  variant: {
    type: '"floating" | "replace"',
    default: '"floating"',
    description: "A pill over the list, or a tinted row that takes the place of head.",
  },
  side: {
    type: '"bottom" | "top"',
    default: '"bottom"',
    description:
      "The edge a floating bar keeps to. At the bottom it goes after the list, at the top before it.",
  },
  strategy: {
    type: '"sticky" | "fixed" | "absolute"',
    default: '"sticky"',
    description:
      "How a floating bar stays in view: sticky within the box that holds the list, fixed in the window, absolute at the edge of a positioned box whose content scrolls.",
  },
  head: {
    type: "ReactNode",
    description:
      'What stands there while nothing is selected, for variant="replace". It keeps its height.',
  },
  showLabels: {
    type: "boolean",
    default: "true",
    description:
      "Whether actions with an icon show their name too. In a narrow bar they show the icon alone in any case.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Buttons of 28 or 32px." },
  label: {
    type: "string",
    default: '"Actions for the selection"',
    description: "Names the bar for screen readers.",
  },
  labels: {
    type: "Partial<SelectionBarLabels>",
    description:
      "The words, for another language: count and selectAll are functions of the number, clear and more are texts.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the numbers. Default the visitor's own.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    default: "the element around the bar",
    description: "The list, where Escape clears the selection and to which the focus goes back.",
  },
};

const countProps: PropDocs<Pick<SelectionBarCountProps, "children">> = {
  children: {
    type: "(count: number) => ReactNode",
    description:
      "Writes the text from the number. What is said aloud, and the text without this, is labels.count.",
  },
};

const actionProps: PropDocs<
  Pick<
    SelectionBarActionProps,
    "icon" | "variant" | "loading" | "shortcut" | "onClick" | "disabled"
  >
> = {
  icon: {
    type: "ReactNode",
    description: "Stands before the name, or for it where there is little room.",
  },
  variant: {
    type: '"default" | "destructive"',
    default: '"default"',
    description: "destructive is red, for an action that removes something.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows a spinner, and lets the other actions wait.",
  },
  shortcut: {
    type: "ReactNode",
    description:
      "The keys that do the same, for the tooltip and the menu. It only shows them: listening to them is up to you.",
  },
  onClick: {
    type: "(event) => unknown",
    description: "What it does. With a promise it shows a spinner until that is settled.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether it can't be used with this selection. The arrow keys still reach it.",
  },
};

export default {
  kind: "component",
  id: "selection-bar",
  title: "Selection Bar",
  description: "Appears when things are selected, says how many and offers what to do with them.",
  category: "feedback",
  keywords: [
    "bulk actions",
    "batch actions",
    "action bar",
    "multi select",
    "select all",
    "contextual toolbar",
    "floating bar",
  ],
  imports: [
    "SelectionBar",
    "SelectionBarAction",
    "SelectionBarActions",
    "SelectionBarClear",
    "SelectionBarCount",
  ],
  usage:
    'export function FileActions({ selected, onClear, onDelete }: {\n  selected: string[];\n  onClear: () => void;\n  onDelete: () => Promise<void>;\n}) {\n  return (\n    <SelectionBar count={selected.length} onClear={onClear}>\n      <SelectionBarCount />\n      <SelectionBarActions>\n        <SelectionBarAction variant="destructive" onClick={onDelete}>\n          Delete\n        </SelectionBarAction>\n      </SelectionBarActions>\n      <SelectionBarClear />\n    </SelectionBar>\n  );\n}',
  clientUsage: true,
  examples: [
    "selection-bar-basic",
    "selection-bar-replace",
    "selection-bar-overflow",
    "selection-bar-select-all",
  ],
  picture: { example: "selection-bar-select-all", press: false },
  exampleTitles: {
    "selection-bar-basic": "Under a list of files",
    "selection-bar-replace": "In the place of a list's head",
    "selection-bar-overflow": "More actions than fit",
    "selection-bar-select-all": "Over all pages",
  },
  notes: [
    {
      id: "place",
      title: "Where to put it",
      text: "Put it in one box with the list, right after it. There it sticks to the bottom of the window while the list is longer, and rests under the last row at the end. The element around it is where Escape clears the selection and where the focus goes back to. If that isn't the list, hand the list over as `target`.",
      code: "<div>\n  <FileList ref={list} />\n  <SelectionBar count={selected.length} target={list} onClear={clear}>\n    …\n  </SelectionBar>\n</div>",
    },
    {
      id: "strategy",
      title: "In a panel that scrolls",
      text: 'Use `strategy="absolute"` when the bar has to stand outside the part that scrolls: the panel needs `relative`, and the list some padding at its end, such as `pb-20`, so its last row can come out from under the bar. `strategy="fixed"` holds it at the window\'s edge, above other bars there that use useEdgeInset, and adds that room by itself.',
    },
    {
      id: "actions",
      title: "Actions",
      text: "Put each `SelectionBarAction` straight into `SelectionBarActions`, the most wanted first: a fragment counts as one. Those that don't fit are drawn in a menu, which closes on a press. So keep a dialog that an action opens outside the bar, and open it from state.",
      code: '<SelectionBarAction variant="destructive" onClick={() => setAsking(true)}>\n  Delete\n</SelectionBarAction>',
    },
  ],
  size: {
    limit: 5200,
    why: "Five parts: the bar with its focus, Escape and place, and a row whose actions are drawn a second time in a menu. It also keeps the button for all in its place until a press beside it is over, and brings a row with the focus out from under itself and the gap at the edge.",
  },
  props: [
    {
      component: "SelectionBar",
      rows: selectionBarProps,
      inherits: everyPropOf("toolbar", "Base UI's Toolbar"),
    },
    { component: "SelectionBarCount", rows: countProps },
    { component: "SelectionBarAction", rows: actionProps },
  ],
  variants: {
    axes: {
      variant: ["floating", "replace"],
      labels: ["text", "icons"],
      state: ["default", "loading", "overflowing"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { state: ["overflowing"], labels: ["icons"] },
        why: "The menu looks the same after icons.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from the list into the bar, and out of it." },
    { keys: "Left and right arrow", action: "Move between its buttons." },
    { keys: "Enter, Space", action: "Presses the button." },
    {
      keys: "Escape",
      action:
        "Clears the selection, from the list or the bar. An open menu, dialog or tooltip closes first, and in a text field it does nothing here.",
    },
  ],
  accessibility:
    "It is a toolbar, named by label, and one Tab stop. It never takes the focus when it appears, so people can go on selecting. The count is said politely, at most once a second. Names stay for screen readers where only icons show, and a tooltip shows them. When the selection becomes empty from the bar, the focus goes back to where it was in the list. A row that gets the focus by keyboard scrolls out from under the bar.",
  motion:
    "A floating bar fades and moves 8px in 150 ms. With reduced motion it is there and gone at once.",
} as const satisfies Item;
