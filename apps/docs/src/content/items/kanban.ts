import type {
  KanbanAddOwnProps,
  KanbanCardOwnProps,
  KanbanCardsOwnProps,
  KanbanColumnHeaderOwnProps,
  KanbanColumnOwnProps,
  KanbanLabels,
  KanbanOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const board: PropDocs<KanbanOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: "What the board shows, for screen readers: Kitchen fit-out.",
  },
  columns: {
    type: "readonly { id; label; limit? }[]",
    required: true,
    description:
      "The columns from first to last, with any fields of your own. limit is how many cards one should have at most.",
  },
  cards: {
    type: "readonly { id; column; lane? }[]",
    required: true,
    description:
      "All cards in one list, with any fields of your own. A column shows its cards in the order of the list.",
  },
  getCardLabel: {
    type: "(card) => string",
    required: true,
    description: "What people call a card. Its handle is named by it: Move Level the floor.",
  },
  children: {
    type: "(column, cards, lane) => ReactNode",
    required: true,
    description:
      "Draws a column with its cards: a KanbanColumn. With lanes it is asked for each lane, and once more for the heads.",
  },
  onMove: {
    type: "(move: { card, from, to }) => void",
    description:
      "Called once for each move, when the card is let go. Give moveCard(cards, move) back as cards. Without it the board can only be read.",
  },
  canMove: {
    type: "(card, to: { column, lane? }) => boolean",
    description:
      "Whether a card may go to another column or lane. Default: everywhere. One that doesn't take it is dimmed during the drag, and isn't in the menu.",
  },
  sorted: {
    type: "boolean",
    default: "false",
    description:
      "For cards that stand in an order of their own, such as by day. They only go to another column or lane, and none up or down.",
  },
  onColumnMove: {
    type: "(move: { column, from, to }) => void",
    description:
      "Lets people put the columns in another order. moveItem(columns, from, to) is that order.",
  },
  onCardOpen: {
    type: "(card) => void",
    description:
      "Makes the title of a card a button, which a press anywhere on the card sets off. A card with an href is a link instead.",
  },
  lanes: {
    type: "readonly { id; label }[]",
    description: "Rows across the columns, such as teams. A card says its own in lane.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the room in the cards.",
  },
  surface: {
    type: '"tinted" | "outlined" | "plain"',
    default: '"tinted"',
    description: "How the columns are set off from the page.",
  },
  columnWidth: {
    type: "string",
    default: '"18rem"',
    description:
      "A length, or minmax(14rem, 1fr) for columns that share the width of the board. On a narrow board a column takes 85% of it.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description: "Gives each column a button that folds it to a strip.",
  },
  collapsed: {
    type: "readonly string[]",
    description: "The ids of the folded columns. Use it with onCollapsedChange.",
  },
  defaultCollapsed: {
    type: "readonly string[]",
    description: "The columns that are folded at the start.",
  },
  onCollapsedChange: {
    type: "(collapsed: string[]) => void",
    description: "Called when somebody folds or unfolds a column.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows placeholders in place of the cards.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be moved or added.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the headings of columns and lanes.",
  },
  labels: {
    type: "Partial<KanbanLabels>",
    description: "The words, for another language. They are in a table of their own.",
  },
};

const column: PropDocs<KanbanColumnOwnProps> = {
  value: { type: "string", required: true, description: "The id of the column." },
};

const header: PropDocs<KanbanColumnHeaderOwnProps> = {
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    description: "The colour of the dot before the name. Without it there is none.",
  },
  count: {
    type: "number | null",
    description:
      "Takes the place of the number of cards, as when only some of them are loaded. null shows none.",
  },
  children: { type: "ReactNode", description: "What stands at the end, such as a menu." },
};

const cards: PropDocs<KanbanCardsOwnProps> = {
  children: {
    type: "ReactNode",
    description: "A KanbanCard for each of the cards that Kanban gave you, in the same order.",
  },
  empty: {
    type: "ReactNode",
    default: '"No cards"',
    description: "What stands here while there are none.",
  },
};

const card: PropDocs<KanbanCardOwnProps> = {
  value: { type: "string", required: true, description: "The id of the card." },
  title: {
    type: "ReactNode",
    required: true,
    description: "What it is about. After four lines it is cut off.",
  },
  href: {
    type: "string",
    description:
      "The address of the card's own page. The title is then a link, which a press anywhere on the card follows.",
  },
  children: { type: "ReactNode", description: "What stands below the title." },
};

const add: PropDocs<KanbanAddOwnProps> = {
  onAdd: {
    type: "(column: string, text: string, lane?: string) => unknown",
    required: true,
    description:
      "Gets the column's id, the text, and with lanes the lane's id. With a promise the text stays in the field until the card is saved, and after a refusal too.",
  },
  children: {
    type: "ReactNode",
    default: '"Add a card"',
    description: "The words on the button.",
  },
};

const labels: PropDocs<KanbanLabels> = {
  handle: {
    type: "(name: string) => string",
    default: '"Move Level the floor"',
    description: "Names the handle of a card or a column.",
  },
  toGroup: {
    type: "(name: string) => string",
    default: '"Move to Done"',
    description: "In the menu of a card, for each other column and lane.",
  },
  up: { type: "string", default: '"Move up"', description: "In the menu of a card." },
  down: { type: "string", default: '"Move down"', description: "In the menu of a card." },
  earlier: { type: "string", default: '"Move earlier"', description: "In the menu of a column." },
  later: { type: "string", default: '"Move later"', description: "In the menu of a column." },
  toStart: { type: "string", default: '"Move to the start"', description: "In both menus." },
  toEnd: { type: "string", default: '"Move to the end"', description: "In both menus." },
  nowhere: {
    type: "string",
    default: '"There is no other place for it"',
    description: "In the menu of a card that can go nowhere.",
  },
  moved: {
    type: "(move: { item; position; count; group }) => string",
    default: '"Level the floor, moved to Done, position 1 of 3"',
    description:
      "Said after a move. group is the column, with lanes Done, On site, and undefined for a column that was moved.",
  },
  interrupted: {
    type: "(card: string) => string",
    default: '"The board has changed, so Level the floor was not moved"',
    description: "Said when a card is gone at the end of its drag.",
  },
  empty: { type: "string", default: '"No cards"', description: "In a column without cards." },
  count: {
    type: "(count: number, limit?: number) => string",
    default: '"4 cards, at most 3"',
    description: "Read in place of the number at a column's name.",
  },
  loading: { type: "string", default: '"Loading cards"', description: "Read while it loads." },
  columns: {
    type: "string",
    default: '"Columns"',
    description: "Names the row of columns above a narrow board.",
  },
  otherLane: {
    type: "string",
    default: '"Other"',
    description: "The lane of cards whose own isn't among lanes.",
  },
  collapse: {
    type: "(column: string) => string",
    default: '"Collapse Done"',
    description: "Names the button that folds a column.",
  },
  expand: {
    type: "(column: string) => string",
    default: '"Expand Done"',
    description: "Names the button that unfolds it.",
  },
  add: { type: "string", default: '"Add a card"', description: "On the button of KanbanAdd." },
  addTo: {
    type: "(column: string) => string",
    default: '"Add a card to Done"',
    description: "The whole name of that button and of its field. It begins with add.",
  },
  save: { type: "string", default: '"Add"', description: "The button below the field." },
  cancel: { type: "string", default: '"Cancel"', description: "The button that closes it." },
  added: {
    type: "(text: string) => string",
    default: '"Added: Buy the paint"',
    description: "Said when a card was added.",
  },
  failed: {
    type: "string",
    default: '"That couldn\'t be added. Your text is still here."',
    description: "Shown and read when onAdd was refused.",
  },
};

export default {
  kind: "component",
  id: "kanban",
  title: "Kanban",
  description: "A board of columns with cards that move from one to the next.",
  category: "data-display",
  keywords: ["board", "drag and drop", "tasks", "swimlanes", "wip limit", "pipeline"],
  imports: ["Kanban", "KanbanColumn", "KanbanColumnHeader", "KanbanCards", "KanbanCard"],
  usageImports: [
    { from: "react", names: ["useState"] },
    { from: "glowyx-ui", names: ["moveCard"] },
  ],
  usage: `const columns = [
  { id: "todo", label: "To do" },
  { id: "done", label: "Done" },
];

export function Board() {
  const [cards, setCards] = useState([
    { id: "1", column: "todo", title: "Level the floor" },
    { id: "2", column: "done", title: "Move the pipes" },
  ]);

  return (
    <Kanban
      label="Kitchen"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => card.title}
      onMove={(move) => setCards((now) => moveCard(now, move))}
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader />
          <KanbanCards>
            {cards.map((card) => (
              <KanbanCard key={card.id} value={card.id} title={card.title} />
            ))}
          </KanbanCards>
        </KanbanColumn>
      )}
    </Kanban>
  );
}`,
  clientUsage: true,
  examples: [
    "kanban-basic",
    "kanban-limits",
    "kanban-lanes",
    "kanban-add-cards",
    "kanban-one-way",
    "kanban-columns",
  ],
  exampleTitles: {
    "kanban-basic": "Three columns of tasks",
    "kanban-limits": "At most three in progress",
    "kanban-lanes": "A lane for each team",
    "kanban-add-cards": "Adding cards",
    "kanban-one-way": "Cards that can't go back",
    "kanban-columns": "Columns that fold and change places",
  },
  props: [
    { component: "Kanban", rows: board },
    { component: "KanbanColumn", rows: column },
    { component: "KanbanColumnHeader", rows: header },
    { component: "KanbanCards", rows: cards },
    { component: "KanbanCard", rows: card },
    { component: "KanbanAdd", rows: add, inherits: partsNote },
    { component: "KanbanLabels", rows: labels },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      surface: ["tinted", "outlined", "plain"],
      lanes: ["off", "on"],
      state: ["ready", "loading", "over-limit"],
    },
    except: [
      {
        when: { size: ["sm", "lg"], state: ["loading", "over-limit"] },
        why: "These are the same in every size.",
      },
      {
        when: { lanes: ["on"], state: ["loading", "over-limit"] },
        why: "These are the same with lanes.",
      },
    ],
  },
  notes: [
    {
      id: "saving",
      title: "Your list is the board",
      text: "The order and the columns are in your list of cards alone. A move shows at once, because you put `moveCard(cards, move)` into your state. Then send it: `move.to` has the column, the index in it, and in `after` the id of the card right above, or `null` at the top. If your server refuses, give the old list back, and the card glides home. The two places swapped take a move back.",
      code: "onMove={async (move) => {\n  setCards(moveCard(cards, move));\n  if (!(await save(move.card.id, move.to))) setCards(cards);\n}}",
    },
    {
      id: "part-of-all",
      title: "Only some of all cards",
      text: "For a board that shows a search or one person's cards, give `cards` the shorter list and do the move in the whole one. `moveCard` goes by the card above, so the place is right in both. It works on a server as well.",
      code: "<Kanban cards={all.filter(isMine)} onMove={(move) => setAll(moveCard(all, move))} … />",
    },
    {
      id: "limits",
      title: "Limits",
      text: "A `limit` forbids nothing: with one card too many the number turns to a warning. To keep cards out, say so in `canMove`.",
      code: 'canMove={(card, to) => to.column !== "doing" || doing.length < 3}',
    },
    {
      id: "lanes",
      title: "Lanes",
      text: "With `lanes` the heads of the columns stay at the top, and the whole board scrolls instead of each column. Your function is asked for each column in each lane, so the header can stay in it, and is drawn only once. In the menu a card goes straight on: to the other columns of its lane, and to the other lanes in its column. A card without a lane stands in an extra one at the end, which takes no others.",
    },
    {
      id: "height",
      title: "How high it is",
      text: "It is as high as its longest column, but at most 80% of the window, and then each column scrolls. For a board that fills a page, give the element around it a height and the board these classes.",
      code: '<Kanban className="h-full max-h-none" … />',
    },
    {
      id: "many",
      title: "Hundreds of cards",
      text: "A column with more than 100 cards draws only those near its view. A drag draws no card again. If your page renders often for other reasons, keep the function inside Kanban the same with `useCallback`.",
    },
    {
      id: "others",
      title: "When others change it, too",
      text: "During a drag the board stays as it was. What has come in between shows once the card is let go, and the card stands below the one that it was dropped under. If the card itself is gone by then, nothing is moved, and screen readers hear why.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "To the title of a card where it can be opened, and to its handle." },
    { keys: "Enter or Space", action: "On a handle: opens the menu with the places it can go to." },
    {
      keys: "Alt + Arrow left or right",
      action: "On a handle: to the column before or after. A column goes by one place itself.",
    },
    { keys: "Alt + Arrow up or down", action: "On a card's handle: up or down in its column." },
    {
      keys: "Escape",
      action: "During a drag: puts the card back. In the field: closes it and keeps the text.",
    },
    { keys: "Enter", action: "In the field: adds the card, and the next one can be typed." },
  ],
  accessibility:
    "Each column is a group with its name, a heading and a list, and each lane is a group around its columns. Nobody has to drag: every card has a handle that opens a menu with all places it can go to. After a move the place is said, and the focus goes along with the card. If the column is folded, its button has the focus. The number of cards is read in words, also when there are too many of them. Handles are 24px.",
  motion:
    "The cards make room over 200 ms, and a card glides to its place. With reduced motion both happen at once.",
  size: {
    limit: 9500,
    why: "The board with its columns, lanes, cards and field is one component, whose parts can do nothing alone.",
  },
  variables: [
    {
      name: "--glowyx-kanban-gap",
      default: "0.75rem",
      description: "The space between two columns.",
      part: ["kanban-columns", "kanban-lane-cells"],
    },
    {
      name: "--glowyx-kanban-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of a column.",
      part: "kanban-column",
    },
    {
      name: "--glowyx-kanban-card-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a card.",
      part: "kanban-card",
    },
    {
      name: "--glowyx-kanban-card-pad",
      default: "0.75rem",
      description: "The space inside a card.",
      part: "kanban-card",
    },
  ],
} as const satisfies Item;
