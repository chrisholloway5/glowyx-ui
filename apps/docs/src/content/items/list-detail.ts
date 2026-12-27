import type {
  ListDetailBackOwnProps,
  ListDetailContentOwnProps,
  ListDetailLabels,
  ListDetailOwnProps,
  UseListDetailReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<ListDetailOwnProps> = {
  open: {
    type: "boolean",
    description:
      "Whether an entry is open. It matters where only one of the two has room. With a router: whether the address names an entry.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether an entry is open at first, when it keeps that itself.",
  },
  onOpenChange: {
    type: "(open: boolean, details: ListDetailChangeDetails) => void",
    description:
      'Called when people go back to the list. details.reason is "back-press", "escape-key" or "imperative-action", and details.event is the event behind it.',
  },
  listWidth: {
    type: "number | string",
    default: '"20rem"',
    description:
      "How wide the list is beside the entry, but never more than 70% of the box. A number counts quarter rems. With resizable it is in rem, px or %.",
  },
  resizable: {
    type: "boolean",
    default: "false",
    description:
      "Lets people drag the line between the two, or move it with the arrow keys or a menu.",
  },
  saveAs: {
    type: "string",
    description: "With resizable: a name to remember the width by, in this browser.",
  },
  narrowBelow: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The width of its own box below which it shows one of the two at a time: 36, 44 or 56rem.",
  },
  aside: {
    type: "ReactNode",
    description:
      "A third column at the end, 18rem wide. It shows from 72rem on, so don't put anything there that people can't find elsewhere.",
  },
  variant: {
    type: '"line" | "cards"',
    default: '"line"',
    description: "A line between the two, or each on a card of its own.",
  },
  labels: {
    type: "Partial<ListDetailLabels>",
    description: "The words it writes itself, for another language. See below.",
  },
};

const contentProps: PropDocs<ListDetailContentOwnProps> = {
  restoreKey: {
    type: "string",
    description:
      "Which entry it shows, such as its id. Each entry then begins at its top, and one that people come back to is where they left it.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Whether the entry is still on its way. It sets aria-busy, and the focus waits for the entry's heading. What to show meanwhile is yours: a Skeleton below the Back button.",
  },
};

const backProps: PropDocs<ListDetailBackOwnProps> = {
  label: {
    type: "string",
    default: '"Back"',
    description: 'What it says. Best is where it leads to, such as "All messages".',
  },
};

const labels: PropDocs<ListDetailLabels> = {
  aside: {
    type: "string",
    default: '"Details"',
    description: "The name of the region that holds aside.",
  },
  resize: {
    type: "string",
    default: '"Resize the list"',
    description: "The name of the line that people drag.",
  },
  smaller: { type: "string", default: '"Make smaller"', description: "In the line's menu." },
  larger: { type: "string", default: '"Make larger"', description: "In the line's menu." },
  close: { type: "string", default: '"Close panel"', description: "In the line's menu." },
  open: { type: "string", default: '"Open panel"', description: "In the line's menu." },
  reset: { type: "string", default: '"Reset size"', description: "In the line's menu." },
};

const hookRows: PropDocs<UseListDetailReturn> = {
  open: { type: "boolean", description: "Whether an entry is open." },
  narrow: {
    type: "boolean",
    description:
      "Whether only one of the two has room. It is false on the server and until the page has been measured.",
  },
  setOpen: {
    type: "(open: boolean) => void",
    description: "Opens the entry, or goes back to the list.",
  },
};

export default {
  kind: "component",
  id: "list-detail",
  title: "List and Detail",
  description: "A list beside the chosen entry; on a phone one at a time, with a way back.",
  category: "layout",
  keywords: ["master detail", "split view", "two pane", "inbox", "sidebar", "mail", "panes"],
  imports: [
    "ListDetail",
    "ListDetailBack",
    "ListDetailContent",
    "ListDetailEmpty",
    "ListDetailList",
  ],
  usageImports: [{ from: "react", names: ["useState"] }],
  clientUsage: true,
  usage:
    'const letters = [\n  { id: "berth", subject: "Your berth in June", text: "We have kept number 14 for you." },\n  { id: "sail", subject: "The sail is ready", text: "The new seam holds." },\n];\n\nexport function Mail() {\n  const [id, setId] = useState<string | null>(null);\n  const letter = letters.find((each) => each.id === id);\n  return (\n    <ListDetail\n      className="h-dvh"\n      open={letter !== undefined}\n      onOpenChange={(open) => !open && setId(null)}\n    >\n      <ListDetailList label="Letters">\n        {letters.map((each) => (\n          <button\n            key={each.id}\n            type="button"\n            aria-current={each.id === id}\n            onClick={() => setId(each.id)}\n            className="block w-full p-3 text-start aria-current:bg-muted"\n          >\n            {each.subject}\n          </button>\n        ))}\n      </ListDetailList>\n      <ListDetailContent label="Letter" restoreKey={id ?? undefined}>\n        {letter ? (\n          <article className="p-4">\n            <ListDetailBack label="Letters" />\n            <h2>{letter.subject}</h2>\n            <p>{letter.text}</p>\n          </article>\n        ) : (\n          <ListDetailEmpty>Choose a letter.</ListDetailEmpty>\n        )}\n      </ListDetailContent>\n    </ListDetail>\n  );\n}',
  examples: [
    "list-detail-messages",
    "list-detail-settings",
    "list-detail-router",
    "list-detail-three-columns",
    "list-detail-resizable",
  ],
  picture: { press: "Nadia", window: 800 },
  exampleTitles: {
    "list-detail-router": "With a router, and entries that load",
    "list-detail-three-columns": "Folders, list and content",
    "list-detail-resizable": "A line to drag, and a third column from 72rem on",
  },
  notes: [
    {
      id: "height",
      title: "Give it a height",
      text: "It fills the box around it, and each part scrolls by itself. That needs a box with a height, such as `h-dvh` or the rest of an app's frame. Without one it grows with its content and the page scrolls.",
    },
    {
      id: "own-width",
      title: "Its own width decides",
      text: "Not the window's: in a narrow panel on a wide screen it shows one part at a time too. Resize this page or the panel and nothing is lost, because both parts stay in the page. The list keeps its place, its filter and the pages it has loaded.",
    },
    {
      id: "chosen-and-open",
      title: "Chosen and open",
      text: "In a mailbox the two are the same: nothing is chosen until people choose. In settings there is always a section to show beside the list, but a phone should begin with the list. Keep two states then, as the settings example does.",
    },
    {
      id: "three-levels",
      title: "One inside another",
      text: "Put a second ListDetail in the content of the first for folders, list and content. A `ListDetailBack` in the inner list leads back to the folders, and one in the inner content to the list.",
    },
    {
      id: "own-entries",
      title: "Entries of your own",
      text: "`useListDetail` tells a component inside whether an entry is open and whether there is room for one part only, and opens and closes it.",
      code: "const { open, narrow, setOpen } = useListDetail();",
    },
  ],
  props: [
    { component: "ListDetail", rows: rootProps, inherits: partsNote },
    { component: "ListDetailContent", rows: contentProps },
    { component: "ListDetailBack", rows: backProps },
    { component: "ListDetailLabels", rows: labels },
    { component: "useListDetail", rows: hookRows },
  ],
  size: {
    limit: 4_000,
    why: "It holds the classes of both forms for three widths, and moves the focus between them.",
  },
  variants: {
    axes: { variant: ["line", "cards"], state: ["empty", "chosen", "loading"] },
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through the list and then the entry. In a narrow box it stays in the part that is shown.",
    },
    {
      keys: "Escape",
      action:
        "In a narrow box: goes back to the list, and a dialog around it stays open. Not while the focus is in a field or a menu is open.",
    },
    { keys: "Arrow keys", action: "On the line of a resizable one: move it." },
  ],
  accessibility:
    "The two parts are regions, so give each a `label`. In a narrow box the hidden one is out of reach for everybody. Opening an entry there moves the focus to its first heading, which is then read out, so begin each entry with one. Back returns the focus to the entry people came from, or to the marked one or the list when that has gone. Beside each other nothing takes the focus away from the list. Mark the chosen entry with `aria-current`.",
  motion:
    "In a narrow box the entry slides in from the end over 200 ms while the list moves a little, and out again. A page that opens with an entry shows it at once, and resizing never slides. With reduced motion nothing does.",
  variables: [
    {
      name: "--glowyx-list-detail-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner of a card.",
      part: ["list-detail-list-pane", "list-detail-content-pane"],
    },
    {
      name: "--glowyx-list-detail-gap",
      default: "0.5rem",
      description: "The space between two cards.",
      part: "list-detail-track",
    },
    {
      name: "--glowyx-list-detail-aside-width",
      default: "18rem",
      description: "How wide the third column is.",
      part: "list-detail-aside",
    },
  ],
} as const satisfies Item;
