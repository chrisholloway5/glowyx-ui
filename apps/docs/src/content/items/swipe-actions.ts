import type { SwipeActionOwnProps, SwipeActionsGroupProps, SwipeActionsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<Omit<SwipeActionsGroupProps, "children">> = {
  menu: {
    type: 'boolean | "button"',
    default: "true",
    description:
      'The same actions in a menu. true is a button where there is a mouse, and a menu under the right button and a long press. "button" is only the button, on every screen. With false your row needs another way to each action.',
  },
  fullSwipe: {
    type: "boolean",
    default: "true",
    description: "Whether a swipe over most of the row runs the action with full.",
  },
  threshold: {
    type: "number",
    default: "0.4",
    description:
      "How much of the actions has to show for them to stay open when the finger lifts, from 0 to 1. A throw opens them sooner.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Turns the swipe and both menus off, as while rows are being chosen.",
  },
  menuLabel: {
    type: "(label: string) => string",
    default: '"Actions for …"',
    description: "The name of the menu's button, for another language.",
  },
};

const rowProps: PropDocs<SwipeActionsOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. What the row is, such as "Message from Ana Silva". The menu\'s button is named after it.',
  },
  start: {
    type: "ReactNode",
    description:
      "The actions that a swipe towards the end brings out: a SwipeAction, or some in a fragment.",
  },
  end: {
    type: "ReactNode",
    description: "The actions that a swipe towards the start brings out.",
  },
  open: {
    type: '"start" | "end" | null',
    description: "Which side is open, when you hold it yourself.",
  },
  defaultOpen: {
    type: '"start" | "end" | null',
    default: "null",
    description: "Which side is open at first.",
  },
  onOpenChange: {
    type: '(open: "start" | "end" | null) => void',
    description: "Called when a side opens or closes.",
  },
  ...options,
  children: { type: "ReactNode", description: "The row." },
};

const actionProps: PropDocs<SwipeActionOwnProps> = {
  label: { type: "string", description: "Required. One or two short words." },
  icon: { type: "ReactNode", description: "An icon beside them." },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description: "The colour behind the row. In the menu only error shows, in red.",
  },
  onAction: {
    type: "() => void",
    description: "Called once, whichever way the action was chosen.",
  },
  full: {
    type: "boolean",
    default: "false",
    description: "A swipe over most of the row runs it. For one action on each side.",
  },
  removes: {
    type: "boolean",
    default: "false",
    description:
      "The row goes with it: it slides out and folds first, in 300ms, and then onAction is called, which has to take the row out at once.",
  },
  disabled: { type: "boolean", default: "false", description: "It can't be chosen." },
};

const groupProps: PropDocs<SwipeActionsGroupProps> = {
  ...options,
  children: { type: "ReactNode", description: "The list, with the rows somewhere in it." },
};

export default {
  kind: "component",
  id: "swipe-actions",
  title: "Swipe Actions",
  description: "Actions behind a row that a swipe brings out, and the same ones in a menu.",
  category: "data-display",
  keywords: ["swipe to delete", "row actions", "mail", "touch", "gesture", "context menu"],
  imports: ["SwipeAction", "SwipeActions"],
  usage:
    'export function Mail({ onArchive }: { onArchive: () => void }) {\n  return (\n    <SwipeActions\n      label="Message from Ana Silva"\n      end={<SwipeAction full label="Archive" onAction={onArchive} />}\n    >\n      <p>The boat is in the water</p>\n    </SwipeActions>\n  );\n}',
  clientUsage: true,
  examples: ["swipe-actions-mail", "swipe-actions-list", "swipe-actions-with-undo"],
  exampleTitles: {
    "swipe-actions-mail": "Mail",
    "swipe-actions-list": "One open at a time",
    "swipe-actions-with-undo": "A removed row that can come back",
  },
  notes: [
    {
      id: "menu",
      title: "Not everybody can swipe",
      text: 'So the same actions are always in a menu: by a button where there is a mouse, and by the right button, a long press or Shift and F10 anywhere on the row. If your row is a link, its own menu of the browser is lost by that. Take `menu="button"` then: the button shows on every screen, and the right button stays with the browser.',
    },
    {
      id: "removing",
      title: "Rows that go",
      text: "Give an action that takes the row away `removes`. The row slides out and folds, and then `onAction` is called: take it out of your list there and then. Don't ask whether somebody is sure, but let them take it back, as with `toastUndo`. In a `SwipeActionsGroup` the focus goes on to the next row. After the last one it is for you to say where it goes.",
    },
    {
      id: "list",
      title: "In a list",
      text: "Render the row as the list's item, and the list stays a list for screen readers. A `SwipeActionsGroup` round the list draws nothing. It closes one row when another opens, and takes the settings for all of them.",
      code: '<SwipeActionsGroup menu="button">\n  <ul>\n    <SwipeActions render={<li />} label="Message from Ana Silva">',
    },
    {
      id: "own-actions",
      title: "Actions of your own",
      text: "`start` and `end` are drawn twice, behind the row and in the menu. So give them only `SwipeAction`s, or components of yours that draw one.",
    },
  ],
  props: [
    { component: "SwipeActions", rows: rowProps, inherits: renderNote("div") },
    {
      component: "SwipeAction",
      rows: actionProps,
      inherits: {
        ...renderNote("button"),
        text: "The ref and any other attribute go to the button behind the row, and not to the menu. More on render in",
      },
    },
    { component: "SwipeActionsGroup", rows: groupProps },
  ],
  variants: {
    axes: {
      side: ["start", "end"],
      tone: ["default", "brand", "info", "success", "warning", "error"],
      actions: [1, 2, 3],
      state: ["closed", "open"],
    },
    except: [
      {
        when: { state: ["closed"], side: ["start"] },
        why: "Nothing of the actions shows in a closed row.",
      },
      {
        when: { state: ["closed"], tone: ["brand", "info", "success", "warning", "error"] },
        why: "Nothing of the actions shows in a closed row.",
      },
      {
        when: { state: ["closed"], actions: [2, 3] },
        why: "Nothing of the actions shows in a closed row.",
      },
      {
        when: { tone: ["brand", "info", "success", "warning", "error"], actions: [2, 3] },
        why: "Each action has a tone of its own, so one shows it.",
      },
      {
        when: { tone: ["brand", "info", "success", "warning", "error"], side: ["start"] },
        why: "The tones are the same on both sides.",
      },
    ],
  },
  exceptions: (["narrow", "rtl"] as const).map((check) => ({
    check,
    example: "variants",
    why: "An open row has moved aside to show its actions, with the start or the end of its words past the edge until a press, Escape or scrolling brings it back.",
  })),
  keyboard: [
    { keys: "Tab", action: "Goes to the button of the menu, and into the row." },
    { keys: "Enter, Space, Arrow Down", action: "On the button: opens the menu." },
    { keys: "Shift + F10", action: "Opens the same menu from anywhere in the row." },
    { keys: "Escape", action: "Closes the menu, or an open row." },
  ],
  accessibility:
    "Every action is in a menu too, so nothing needs a swipe. Its button is named after the row, and is there for screen readers and keyboards also where only fingers are at work and it doesn't show. The actions behind a closed row can't be reached with Tab. A drag that goes more up than sideways scrolls the page, and one from the edge of the screen goes back a page as ever. The right button on a row opens this menu instead of the browser's, which menu=\"button\" leaves alone.",
  motion:
    "The row follows the finger, and settles in 200ms. A row that goes slides out and folds in 300ms. With reduced motion it opens, closes and goes at once.",
  size: {
    limit: 4_700,
    why: "It is a gesture with its marks, two menus with the same actions, a row that folds as it goes, and a group that hands on the focus.",
  },
} as const satisfies Item;
