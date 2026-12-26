import type {
  SetupChecklistActionOwnProps,
  SetupChecklistContentOwnProps,
  SetupChecklistHeaderOwnProps,
  SetupChecklistItemOwnProps,
  SetupChecklistOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<SetupChecklistOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "A SetupChecklistHeader, the items and a SetupChecklistDone, straight in it. A fragment is fine, and a component of your own that takes an item's id and title.",
  },
  value: {
    type: "readonly string[]",
    description: "The ids of the items that are done. Your app knows them: nothing is stored here.",
  },
  item: {
    type: "string | null",
    description: "The id of the item that is open, when you decide that. null for none.",
  },
  defaultItem: {
    type: "string | null",
    description: "The one that is open at first. Default the first that isn't done.",
  },
  onItemChange: {
    type: "(item: string | null, details) => void",
    description:
      'Called when another item opens, or none. details.reason is "item-done" when that happened because the open one got done.',
  },
  expanded: {
    type: "boolean",
    description:
      "Whether the list is unfolded, when you decide that. For a floating one, whether it is open.",
  },
  defaultExpanded: {
    type: "boolean",
    description: "Whether it is unfolded at first. Default true, and false for a floating one.",
  },
  onExpandedChange: {
    type: "(expanded: boolean, details) => void",
    description: "Called when somebody folds or unfolds it.",
  },
  rememberAs: {
    type: "string",
    description:
      "The key under which this browser remembers whether it is folded. Not for a floating one, which is closed at first.",
  },
  closable: {
    type: "boolean",
    default: "false",
    description: "Adds a cross that takes the whole list away.",
  },
  open: {
    type: "boolean",
    description: "Whether it is there at all, when you decide that.",
  },
  defaultOpen: {
    type: "boolean",
    default: "true",
    description: "Whether it is there at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      "Called when somebody takes it away. Store that with the account, or it is there again on the next visit.",
  },
  restoreHint: {
    type: "ReactNode",
    description:
      "Stands in its place once somebody has taken it away, and says where to find it again.",
  },
  variant: {
    type: '"card" | "plain" | "floating"',
    default: '"card"',
    description: "A card, only its content, or a button in the corner that opens it.",
  },
  progress: {
    type: '"bar" | "ring" | "count"',
    default: '"bar"',
    description: "How the header shows how far one has got.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the rows and the title.",
  },
  sequential: {
    type: "boolean",
    default: "false",
    description: "Whether each item waits for those before it. Nothing waits for an optional one.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5",
    default: "2",
    description: "The level of the heading. Those of the items are one lower.",
  },
  position: {
    type: '"bottom-end" | "bottom-start"',
    default: '"bottom-end"',
    description: "The corner of a floating one.",
  },
  strategy: {
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description: "Whether a floating one stands in the window, or in a positioned box around it.",
  },
  labels: {
    type: "Partial<SetupChecklistLabels>",
    description:
      "The words, for another language: count, done, optional, locked, tick, toggle, close, itemDone and allDone.",
  },
};

const headerProps: PropDocs<SetupChecklistHeaderOwnProps> = {
  children: { type: "ReactNode", description: "The title. It names the list." },
  description: { type: "ReactNode", description: "A line below the title." },
};

const itemProps: PropDocs<SetupChecklistItemOwnProps> = {
  id: { type: "string", description: "Its name in value. Required." },
  title: { type: "string", description: "What there is to do. Required." },
  done: {
    type: "boolean",
    description: "Whether it is done. Default: whether its id is in value.",
  },
  onDoneChange: {
    type: "(done: boolean) => void",
    description:
      "Puts a checkbox before the title, for what only the person knows. Called when it is pressed.",
  },
  optional: {
    type: "boolean",
    default: "false",
    description: "Says that it can be left out. It doesn't count, and nothing waits for it.",
  },
  disabledReason: {
    type: "ReactNode",
    description: "Locks the item, and says why below its title.",
  },
  children: {
    type: "ReactNode",
    description: "A SetupChecklistContent. An item without one is a plain row.",
  },
};

const contentProps: PropDocs<SetupChecklistContentOwnProps> = {
  children: { type: "ReactNode", description: "A text, and a SetupChecklistAction." },
  media: {
    type: "ReactNode",
    description: "A picture. It stands at the end where there is room, else below.",
  },
};

const actionProps: PropDocs<SetupChecklistActionOwnProps> = {
  href: {
    type: "string",
    description:
      "Where it leads: it is then a link, and without it a button. For your router's own link pass render too.",
  },
};

export default {
  kind: "component",
  id: "setup-checklist",
  title: "Setup Checklist",
  description: "The first things to do in a new account, with how far one has got.",
  category: "feedback",
  keywords: [
    "onboarding checklist",
    "getting started",
    "first steps",
    "setup guide",
    "activation",
    "to-do progress",
    "launch checklist",
  ],
  imports: [
    "SetupChecklist",
    "SetupChecklistAction",
    "SetupChecklistContent",
    "SetupChecklistHeader",
    "SetupChecklistItem",
  ],
  usage:
    'export function FirstSteps({ done }: { done: string[] }) {\n  return (\n    <SetupChecklist value={done}>\n      <SetupChecklistHeader>First steps</SetupChecklistHeader>\n      <SetupChecklistItem id="team" title="Invite your team">\n        <SetupChecklistContent>\n          <p>Up to five people work with you at no extra cost.</p>\n          <SetupChecklistAction href="/team">Invite people</SetupChecklistAction>\n        </SetupChecklistContent>\n      </SetupChecklistItem>\n    </SetupChecklist>\n  );\n}',
  examples: [
    "setup-checklist-basic",
    "setup-checklist-floating",
    "setup-checklist-sequential",
    "setup-checklist-by-hand",
    "setup-checklist-all-done",
  ],
  exampleTitles: {
    "setup-checklist-basic": "Five first steps",
    "setup-checklist-floating": "From a corner",
    "setup-checklist-sequential": "One after the other, with reasons",
    "setup-checklist-by-hand": "Items that people tick themselves",
    "setup-checklist-all-done": "The last state",
  },
  notes: [
    {
      id: "length",
      title: "How many items",
      text: "Three to six. A list of over eight is a sign to split it, or to mark what can wait as `optional`: an optional item doesn't count towards the total.",
    },
    {
      id: "done",
      title: "Who says what is done",
      text: "Your app. Pass the ids as `value` when a page is opened, and again when something has changed: what somebody has done on another page, or a colleague, then ticks itself. The list goes on to the next item only when the open one got done, so nobody is taken away from what they read. For what only the person knows, give an item `onDoneChange`.",
    },
    {
      id: "gone",
      title: "Taking it away",
      text: "With `closable` people can take the list away, also when all is done: it never goes by itself. Store that in `onOpenChange`, and say with `restoreHint` where to find it again.",
      code: '<SetupChecklist\n  closable\n  open={!account.hasClosedSetup}\n  onOpenChange={() => closeSetup()}\n  restoreHint="You find the steps again under Help."\n>',
    },
  ],
  props: [
    { component: "SetupChecklist", rows: listProps, inherits: partsNote },
    { component: "SetupChecklistHeader", rows: headerProps },
    { component: "SetupChecklistItem", rows: itemProps },
    { component: "SetupChecklistContent", rows: contentProps },
    { component: "SetupChecklistAction", rows: actionProps },
  ],
  variants: {
    axes: {
      variant: ["card", "plain", "floating"],
      progress: ["bar", "ring", "count"],
      item: ["open", "done", "optional", "locked"],
      size: ["md", "sm"],
    },
    except: [
      {
        when: { variant: ["floating"], progress: ["ring", "count"] },
        why: "The button in the corner has a ring and the count in any case.",
      },
      {
        when: { variant: ["floating"], item: ["open", "optional", "locked"] },
        why: "The items are in the popover, where they look as in a card.",
      },
    ],
  },
  size: {
    limit: 5600,
    why: "Six parts, three ways to stand on a page, items that lock, count and go on by themselves.",
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the checkbox of an item, to its title and to what is open." },
    { keys: "Enter, Space", action: "Opens or closes the item, or folds the list." },
    { keys: "Escape", action: "Closes a floating one." },
  ],
  accessibility:
    "A section named by its title, with an ordered list. Each item's title is a heading with a button in it, and its state is read as a word. The checkbox of an item stands beside that button. A locked item is no button, and its reason is read with it. The count is the value of the progress bar. When an item gets done, that is said politely, and when several do at once, only the count.",
  motion:
    "Items open and close in 150 ms, and the progress bar fills in the same time. With reduced motion both are there at once.",
  variables: [
    {
      name: "--glowyx-setup-checklist-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the card.",
    },
    {
      name: "--glowyx-setup-checklist-pad",
      default: "1.25rem",
      description: "The space inside the card and the popup.",
      part: ["setup-checklist", "setup-checklist-popup"],
    },
    {
      name: "--glowyx-setup-checklist-list-width",
      default: "24rem",
      description: "How wide the popup is.",
      part: "setup-checklist-popup",
    },
  ],
} as const satisfies Item;
