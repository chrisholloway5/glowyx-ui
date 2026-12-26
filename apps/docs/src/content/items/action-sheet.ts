import type {
  ActionSheetCheckboxItemOwnProps,
  ActionSheetContentOwnProps,
  ActionSheetHeaderOwnProps,
  ActionSheetItemOwnProps,
  ActionSheetLinkItemOwnProps,
  ActionSheetProps,
  ActionSheetRadioGroupOwnProps,
  ActionSheetRadioItemOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import {
  alignOffsetRow,
  alignRow,
  collisionPaddingRow,
  containerRow,
  sideOffsetRow,
  sideRow,
} from "../shared/popups.ts";
import type { PropDocs, PropRow } from "../types.ts";

const rootProps: PropDocs<ActionSheetProps> = {
  breakpoint: {
    type: "string",
    default: '"(min-width: 40rem)"',
    description: "The media query of the screens on which it is a menu. On all others, a sheet.",
  },
  forceMode: {
    type: '"menu" | "sheet"',
    description: "Makes it a menu, or a sheet, on every screen.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description:
      "Whether it starts open, when you do not control it. On a page that a server drew, it opens once the screen is known.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      'Called when it opens or closes, in either form. `details.reason` is "item-press" after an item, and `details.cancel()` keeps it as it is.',
  },
  onOpenChangeComplete: {
    type: "(open: boolean) => void",
    description: "Called once it has opened or closed, after the movement.",
  },
  children: {
    type: "ReactNode",
    description: "An ActionSheetTrigger and an ActionSheetContent.",
  },
};

const ofTheMenu = (row: PropRow): PropRow => ({
  ...row,
  description: `${row.description} The sheet takes no notice of it.`,
});

const contentProps: PropDocs<Omit<ActionSheetContentOwnProps, "anchor">> = {
  side: ofTheMenu(sideRow("the menu", "the trigger")),
  sideOffset: sideOffsetRow("the trigger", "the menu"),
  align: alignRow("the menu", "the trigger"),
  alignOffset: alignOffsetRow("the menu"),
  collisionPadding: collisionPaddingRow("the menu"),
  container: containerRow("it"),
  finalFocus: {
    type: "RefObject<HTMLElement | null> | boolean | function",
    description: "What gets the focus on closing. Without it, the trigger.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "Names the sheet's handle, which closes it, for your language.",
  },
};

const headerProps: PropDocs<ActionSheetHeaderOwnProps> = {
  icon: { type: "ReactNode", description: "A picture before the name, such as a File Type Icon." },
  description: { type: "ReactNode", description: "A line below the name." },
};

const text = {
  icon: { type: "ReactNode", description: "An icon before the text." },
  description: {
    type: "ReactNode",
    description: "Smaller text below it, for what the first line doesn't say.",
  },
} satisfies Record<string, PropRow>;

const closeOnClick = (isOn: boolean): PropRow => ({
  type: "boolean",
  default: String(isOn),
  description: "Whether a press closes the menu or the sheet.",
});

const itemProps: PropDocs<ActionSheetItemOwnProps> = {
  onClick: {
    type: "(event) => void",
    description: "What the item is for. It runs on a press, a tap or Enter.",
  },
  ...text,
  variant: {
    type: '"default" | "destructive"',
    default: '"default"',
    description: "`destructive` is red, for an action that removes something.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can be read, but not pressed. Say why in `description`.",
  },
  closeOnClick: closeOnClick(true),
  opensDialog: {
    type: "boolean",
    default: "false",
    description:
      "For an item that opens a dialog. On a phone `onClick` waits until the sheet has gone, and screen readers say that a dialog comes.",
  },
};

const linkProps: PropDocs<ActionSheetLinkItemOwnProps> = {
  ...text,
  closeOnClick: closeOnClick(true),
};

const checkboxProps: PropDocs<ActionSheetCheckboxItemOwnProps> = {
  checked: {
    type: "boolean",
    description: "Whether it is ticked. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description: "Whether it starts ticked. It is forgotten when the menu or the sheet closes.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called on a press. `details.cancel()` leaves it as it is.",
  },
  ...text,
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can be read, but not changed.",
  },
  closeOnClick: closeOnClick(false),
};

const radioGroupProps: PropDocs<ActionSheetRadioGroupOwnProps<unknown>> = {
  value: {
    type: "any",
    description: "The `value` of the chosen item. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "any",
    description: "The item that starts chosen. It is forgotten when the menu or the sheet closes.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description: "Called with the `value` of the item that somebody chose.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes all of them out of use." },
};

const radioProps: PropDocs<ActionSheetRadioItemOwnProps> = {
  value: {
    type: "any",
    required: true,
    description: "What the group's `value` is while this one is chosen.",
  },
  ...text,
  disabled: { type: "boolean", default: "false", description: "It can be read, but not chosen." },
  closeOnClick: {
    ...closeOnClick(false),
    description: "Whether a press closes the menu or the sheet. The arrow keys never do.",
  },
};

export default {
  kind: "component",
  id: "action-sheet",
  title: "Action Sheet",
  description: "A menu on wide screens that is a sheet of large buttons on phones.",
  category: "overlays",
  keywords: [
    "mobile menu",
    "action menu",
    "options sheet",
    "more button",
    "bottom menu",
    "responsive menu",
  ],
  imports: [
    "ActionSheet",
    "ActionSheetCancel",
    "ActionSheetContent",
    "ActionSheetItem",
    "ActionSheetTrigger",
    "Button",
  ],
  usage:
    'export function MessageActions() {\n  return (\n    <ActionSheet>\n      <ActionSheetTrigger render={<Button variant="outline" />}>Options</ActionSheetTrigger>\n      <ActionSheetContent>\n        <ActionSheetItem>Reply</ActionSheetItem>\n        <ActionSheetItem variant="destructive">Delete</ActionSheetItem>\n        <ActionSheetCancel />\n      </ActionSheetContent>\n    </ActionSheet>\n  );\n}',
  examples: [
    "action-sheet-basic",
    "action-sheet-header",
    "action-sheet-groups",
    "action-sheet-opens-dialog",
  ],
  exampleTitles: {
    "action-sheet-basic": "Three things to do",
    "action-sheet-header": "About one file",
    "action-sheet-groups": "The order of a list",
    "action-sheet-opens-dialog": "An item that opens a dialog",
  },
  notes: [
    {
      id: "which-one",
      title: "Which of them to take",
      text: "Action Sheet is for a list of things to do on pages that people also open on a phone, where the rows of a Menu are small and lie under the finger. For filters or a form beside a button take Responsive Popover.",
    },
    {
      id: "form",
      title: "Which form it takes",
      text: "It is settled when it opens, and stays until it has closed, so that nothing is lost when somebody turns the phone. A header and a cancel button are the sheet's: the menu leaves them out, as it stands beside the thing itself and closes on a press anywhere. Both go straight into ActionSheetContent, not into a component of your own there.",
    },
    {
      id: "dialogs",
      title: "Opening a dialog",
      text: "Give the item `opensDialog` and let its `onClick` open a dialog whose open state you hold, as the last example does. On a phone the sheet leaves first and the dialog comes then, so there are never two over each other. Closing the dialog puts the focus back on the trigger. Don't use it for sharing or copying: browsers allow both only in the press itself.",
    },
    {
      id: "no-submenus",
      title: "No submenus",
      text: "A sheet has nothing beside it where one could open. Put what belongs together into an ActionSheetGroup with a label, or let an item open a dialog.",
    },
    {
      id: "slots",
      title: "Styling its parts",
      text: "The parts are those of Menu or Bottom Sheet, with their `data-slot`, and what you have styled there holds here too. The rows of the sheet are its own, such as `action-sheet-item`. The content says in `data-mode` which form it has.",
      code: '<ActionSheetItem className="in-data-[mode=sheet]:min-h-14">Reply</ActionSheetItem>',
    },
  ],
  props: [
    { component: "ActionSheet", rows: rootProps },
    {
      component: "ActionSheetTrigger",
      rows: {
        disabled: {
          type: "boolean",
          default: "false",
          description: "Takes it out of use. Without a single item it is so by itself.",
        },
      },
      inherits: {
        text: "Also takes every prop, but for handle and payload, of",
        label: "Base UI Menu.Trigger",
        href: baseUi("menu"),
      },
    },
    { component: "ActionSheetContent", rows: contentProps },
    { component: "ActionSheetHeader", rows: headerProps },
    { component: "ActionSheetItem", rows: itemProps },
    { component: "ActionSheetLinkItem", rows: linkProps },
    { component: "ActionSheetCheckboxItem", rows: checkboxProps },
    { component: "ActionSheetRadioGroup", rows: radioGroupProps },
    { component: "ActionSheetRadioItem", rows: radioProps },
  ],
  variants: {
    axes: {
      mode: ["menu", "sheet"],
      item: ["default", "destructive", "disabled", "checked"],
      description: [false, true],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens it. On an item, chooses it." },
    { keys: "Arrow Down, Arrow Up", action: "In the menu, move between the items." },
    { keys: "Letters", action: "In the menu, move to the item that begins with them." },
    {
      keys: "Tab, Shift + Tab",
      action: "In the sheet, move between the items, and stay in it.",
    },
    {
      keys: "Arrow keys",
      action: "In the sheet, change the choice in an ActionSheetRadioGroup.",
    },
    { keys: "Escape", action: "Closes it and returns focus to the trigger." },
  ],
  accessibility:
    "On a wide screen it is a menu. The sheet is a dialog with plain buttons and links in it, since that is what people expect who find their way by touch and hearing; checkbox and radio items are real checkboxes and radio buttons there. The dialog is named by its header, or without one by its trigger, so an icon alone needs a name. Rows are at least 48px high. Closing gives the focus back to the trigger.",
  motion:
    "The menu fades and scales in over 150 ms, the sheet slides up over 250 ms and follows the finger. With reduced motion both are there at once.",
  size: {
    limit: 4_200,
    why: "Each of its thirteen parts is there in two forms, as a part of Menu and as a row of the sheet.",
  },
  variables: [
    {
      name: "--glowyx-action-sheet-item-height",
      default: "3rem",
      description: "The least height of an action.",
      part: "action-sheet-item",
    },
    {
      name: "--glowyx-action-sheet-item-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of an action.",
      part: "action-sheet-item",
    },
  ],
} as const satisfies Item;
