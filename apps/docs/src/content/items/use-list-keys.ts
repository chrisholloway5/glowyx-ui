import type { UseListKeysOptions, UseListKeysReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseListKeysOptions> = {
  ids: {
    type: "readonly Id[]",
    description: "The rows that are loaded, in the order they are shown.",
  },
  columns: {
    type: "readonly string[]",
    description: "The names of the cells of a row. Without it the row itself takes the focus.",
  },
  label: { type: "string", description: "The name of the list for screen readers." },
  current: { type: "Id | null", description: "The row the keys act on, when you hold it." },
  defaultCurrent: {
    type: "Id | null",
    default: "null",
    description: "The row to begin with. null is the first one.",
  },
  onCurrentChange: {
    type: "(id: Id) => void",
    description: "Called when another row becomes current.",
  },
  onOpen: {
    type: "(id: Id) => void",
    description:
      "Called by Enter on the current row. Without it Enter goes into the cell, as F2 does.",
  },
  selectionMode: {
    type: '"none" | "multiple"',
    default: '"multiple"',
    description: "Whether rows can be chosen. With none the keys for it go, also from help.",
  },
  selected: { type: "readonly Id[]", description: "The chosen rows, when you hold them." },
  defaultSelected: { type: "readonly Id[]", default: "[]", description: "Chosen to begin with." },
  onSelectedChange: { type: "(ids: Id[]) => void", description: "Called when the choice changes." },
  actions: {
    type: "{ key, label, run(ids), repeat? }[]",
    default: "[]",
    description:
      "What one letter does. run gets the chosen rows if the current one is among them, else the current one, and may return a promise.",
  },
  onActionError: {
    type: "(error: unknown, key: string, ids: Id[]) => void",
    description:
      "Called when the promise of an action is refused. Without it, the console says so.",
  },
  letters: {
    type: '"focus" | "page" | false',
    default: '"focus"',
    description: "Where the letters are heard: in the list, on the whole page, or nowhere.",
  },
  onReveal: {
    type: "(id: Id) => void",
    description: "Called before the focus goes to a row, to bring one in that isn't drawn.",
  },
  emptyFocus: {
    type: "RefObject<HTMLElement | null>",
    description: "Gets the focus when the last row goes, such as the heading of the list.",
  },
  labels: {
    type: "Partial<UseListKeysLabels>",
    description: "Other words for the list of shortcuts.",
  },
};

export default {
  kind: "hook",
  id: "use-list-keys",
  title: "useListKeys",
  description: "Keys like a mail program's for a list: move, open, choose, and one letter to act.",
  category: "hooks",
  keywords: [
    "keyboard navigation",
    "j k",
    "inbox shortcuts",
    "range selection",
    "shift select",
    "data grid keys",
  ],
  imports: ["useListKeys"],
  usage: `export function Inbox({ mail, onOpen, onArchive }: {
  mail: { id: string; subject: string }[];
  onOpen: (id: string) => void;
  onArchive: (ids: string[]) => Promise<void>;
}) {
  const list = useListKeys({
    ids: mail.map((each) => each.id),
    columns: ["subject"],
    label: "Inbox",
    onOpen,
    actions: [{ key: "e", label: "Archive", run: onArchive }],
  });

  return (
    <table {...list.listProps}>
      <tbody>
        {mail.map((each) => (
          <tr key={each.id} {...list.rowProps(each.id)}>
            <td {...list.cellProps(each.id, "subject")}>{each.subject}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}`,
  clientUsage: true,
  examples: ["use-list-keys-mail", "use-list-keys-with-actions", "use-list-keys-paged"],
  exampleTitles: {
    "use-list-keys-mail": "An inbox with a checkbox, Enter and one letter",
    "use-list-keys-with-actions": "Letters on the whole page, with a switch and a list of keys",
    "use-list-keys-paged": "Whole rows, loaded a few at a time",
  },
  notes: [
    {
      id: "keys",
      title: "The keys",
      text: "Up and Down go to the row above or below, in the same column. Left and Right go along the row as the eye does, Home and End to the first or last column (without columns, row), and with Ctrl to the first or last row. Page Up and Page Down go by ten rows. Enter opens. Shift+Space chooses the row or takes the choice back, Shift with Up or Down chooses from that row on, Ctrl or Command+A chooses all loaded rows and Escape clears. With `selectionMode` none nothing can be chosen. F2 goes into a cell with a field or several controls, and Escape goes back.",
    },
    {
      id: "markup",
      title: "What to draw",
      text: "Spread `listProps` on the element round the rows, such as a table, `rowProps(id)` on each row and `cellProps(id, name)` on each cell. Give cells and rows a focus ring, and chosen rows a sign besides their colour. A cell with one button, link or checkbox hands the focus to it. A row that lacks a column takes the focus in its first cell.",
    },
    {
      id: "letters",
      title: "Single letters need a switch",
      text: 'With `letters: "page"` a letter acts wherever the focus is, which gets in the way of people who speak to their computer. Offer a setting that turns it off (WCAG 2.1.4), and mark the row that has `data-current`, or nobody sees what the letter will act on. Letters never fire in fields, with Ctrl, Alt or Command, under an open dialog or while a word is composed.',
    },
    {
      id: "gone",
      title: "When rows go",
      text: "The next row becomes current, at the end the one before, and takes the focus if the focus was in the list. When none is left it goes to `emptyFocus`. A menu in the row needs nothing for that, but a dialog that stands beside the list does: call `focus()` in its `finalFocus`. An action whose promise is refused may bring rows back: the focus stays where the reader is by then. The choice keeps the ids of rows that aren't loaded: take them out yourself when a row is gone for good.",
    },
    {
      id: "choice",
      title: "Checkboxes and the owner",
      text: "A checkbox in a row changes `selected` itself. Shift then goes on from the row it chose, and what it took back stays out. When you hold `current` and change it, the focus goes along if it was in the list, but never out of a field in use.",
    },
    {
      id: "back",
      title: "Back to the list",
      text: "`focus()` puts the focus on the current row, and `focus(id)` on another one. Call it when somebody comes back from what Enter has opened: it waits until the row is drawn.",
    },
    {
      id: "many",
      title: "Long lists",
      text: "`rowProps` holds plain values only, so a memoised row is drawn again only when it changes. The hook draws no virtual rows: `onReveal` asks you to bring a row in, and the focus waits for it. While the current row isn't drawn, Tab comes to the first one that is.",
    },
  ],
  signature:
    "useListKeys<Id extends string>(options: UseListKeysOptions<Id>): UseListKeysReturn<Id>",
  parameters: {
    "options.ids": options.ids,
    "options.columns": options.columns,
    "options.label": options.label,
    "options.current": options.current,
    "options.defaultCurrent": options.defaultCurrent,
    "options.onCurrentChange": options.onCurrentChange,
    "options.onOpen": options.onOpen,
    "options.selectionMode": options.selectionMode,
    "options.selected": options.selected,
    "options.defaultSelected": options.defaultSelected,
    "options.onSelectedChange": options.onSelectedChange,
    "options.actions": options.actions,
    "options.onActionError": options.onActionError,
    "options.letters": options.letters,
    "options.onReveal": options.onReveal,
    "options.emptyFocus": options.emptyFocus,
    "options.labels": options.labels,
  },
  returns: {
    type: "UseListKeysReturn<Id>",
    description: "Props for the list, its rows and cells, and where things stand.",
    rows: {
      listProps: { type: "object", description: "For the element round all rows: a grid." },
      rowProps: { type: "(id: Id) => object", description: "For a row." },
      cellProps: { type: "(id: Id, column: string) => object", description: "For a cell." },
      help: {
        type: "{ keys, label }[]",
        description: "The keys that do something, as ShortcutsHelp takes them.",
      },
      current: { type: "Id | null", description: "The row the keys act on." },
      selected: { type: "Id[]", description: "The chosen rows among those loaded." },
      focus: {
        type: "(id?: Id) => void",
        description: "Puts the focus on a row, by default the current one, as soon as it is drawn.",
      },
    } satisfies Record<keyof UseListKeysReturn, unknown>,
  },
  accessibility:
    "The rows are a grid with one Tab stop, so Tab passes the list in one step. Screen readers hear which rows are chosen. Whatever a letter does needs a button too.",
} as const satisfies Item;
