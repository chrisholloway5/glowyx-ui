import type {
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuItemProps,
  MenuLinkItemProps,
  MenuProps,
  MenuRadioGroupProps,
  MenuTriggerProps,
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

const menuProps: PropDocs<Pick<MenuProps, "open" | "defaultOpen" | "onOpenChange" | "modal">> = {
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  modal: {
    type: "boolean",
    default: "true",
    description:
      "Whether the rest of the page is locked while it is open. Pass false to let the page keep scrolling and take presses.",
  },
};

const menuTriggerProps: PropDocs<Pick<MenuTriggerProps, "openOnHover" | "delay">> = {
  openOnHover: {
    type: "boolean",
    default: "false",
    description: "Also opens it when the pointer rests on the trigger.",
  },
  delay: {
    type: "number",
    default: "100",
    description: "How long the pointer rests on the trigger before it opens, in milliseconds.",
  },
};

/** A row of MenuContent whose default is another one inside a MenuSub. */
const inSubmenu = (row: PropRow, defaultValue: string): PropRow => ({
  ...row,
  description: `${row.description} In a submenu the default is ${defaultValue}.`,
});

const menuContentProps: PropDocs<
  Pick<
    MenuContentProps,
    "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "container"
  >
> = {
  side: inSubmenu(sideRow("the menu", "the trigger"), '"inline-end"'),
  sideOffset: sideOffsetRow("the menu", "the trigger"),
  align: inSubmenu(alignRow("the menu", "the trigger"), '"start"'),
  alignOffset: alignOffsetRow("the menu"),
  collisionPadding: collisionPaddingRow("the menu"),
  container: containerRow("the menu"),
};

const menuItemProps: PropDocs<
  Pick<MenuItemProps, "variant" | "onClick" | "closeOnClick" | "disabled">
> = {
  variant: {
    type: '"default" | "destructive"',
    default: '"default"',
    description:
      'How the item looks. "destructive" colours it red, for an action that removes something.',
  },
  onClick: {
    type: "(event) => void",
    description: "Called when the item is chosen, by a press or by Enter or Space.",
  },
  closeOnClick: {
    type: "boolean",
    default: "true",
    description: "Whether choosing the item closes the menu.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Dims the item, which can't be chosen. The arrow keys still stop at it, so that a screen reader can read it.",
  },
};

const menuLinkItemProps: PropDocs<Pick<MenuLinkItemProps, "href" | "closeOnClick">> = {
  href: {
    type: "string",
    description: "The address of the page it goes to.",
  },
  closeOnClick: {
    type: "boolean",
    default: "true",
    description: "Whether choosing the item closes the menu.",
  },
};

const menuCheckboxItemProps: PropDocs<
  Pick<MenuCheckboxItemProps, "checked" | "defaultChecked" | "onCheckedChange" | "closeOnClick">
> = {
  checked: {
    type: "boolean",
    description: "Whether it is checked. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description: "Whether it starts checked, when you do not control it.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called when it is checked or unchecked.",
  },
  closeOnClick: {
    type: "boolean",
    default: "false",
    description: "Whether choosing the item closes the menu.",
  },
};

const menuRadioGroupProps: PropDocs<
  Pick<MenuRadioGroupProps, "value" | "defaultValue" | "onValueChange">
> = {
  value: {
    type: "string",
    description: "The chosen item's value. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "string",
    description: "The value chosen at first, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called when another item is chosen.",
  },
};

export default {
  kind: "component",
  id: "menu",
  title: "Menu",
  description: "A list of actions that opens from a button.",
  category: "overlays",
  keywords: [
    "dropdown",
    "dropdown menu",
    "actions menu",
    "submenu",
    "overflow menu",
    "more button",
  ],
  imports: [
    "Button",
    "Menu",
    "MenuContent",
    "MenuItem",
    "MenuSeparator",
    "MenuShortcut",
    "MenuTrigger",
  ],
  usage:
    'export function OptionsMenu() {\n  return (\n    <Menu>\n      <MenuTrigger render={<Button variant="outline" />}>Options</MenuTrigger>\n      <MenuContent>\n        <MenuItem>\n          Edit <MenuShortcut>⌘E</MenuShortcut>\n        </MenuItem>\n        <MenuItem>\n          Duplicate <MenuShortcut>⌘D</MenuShortcut>\n        </MenuItem>\n        <MenuSeparator />\n        <MenuItem>Archive</MenuItem>\n        <MenuItem variant="destructive">Delete</MenuItem>\n      </MenuContent>\n    </Menu>\n  );\n}',
  examples: ["menu-basic", "menu-checkbox-radio", "menu-submenu", "menu-alert-dialog"],
  notes: [
    {
      id: "groups",
      title: "Groups and submenus",
      text: "A MenuGroupLabel must sit inside a MenuGroup or a MenuRadioGroup: anywhere else the menu throws an error when it opens. In a right-to-left page inside DirectionProvider, submenus open to the left.",
    },
    {
      id: "marks",
      title: "A mark beside a label",
      text: "A mark of a set size that holds text or an icon, such as a circle with initials, needs the class `shrink-0` to keep its width beside a label that wraps; Avatar, Badge, Kbd and icons have it already.",
    },
    {
      id: "dialogs",
      title: "Asking before an item acts",
      text: "To confirm an action such as Delete, let the item's `onClick` open an Alert Dialog whose open state you hold, as the last example does. The item stays a menu item for screen readers, and closing the dialog puts the focus back on the menu's button. An AlertDialogTrigger that renders a MenuItem looks the same, but is read as a button inside the menu.",
    },
  ],
  props: [
    {
      component: "Menu",
      rows: menuProps,
      inherits: {
        text: "For the other props of Menu and its parts, see",
        label: "Base UI Menu",
        href: baseUi("menu"),
      },
    },
    { component: "MenuTrigger", rows: menuTriggerProps },
    { component: "MenuContent", rows: menuContentProps },
    { component: "MenuItem", rows: menuItemProps },
    { component: "MenuLinkItem", rows: menuLinkItemProps },
    { component: "MenuCheckboxItem", rows: menuCheckboxItemProps },
    { component: "MenuRadioGroup", rows: menuRadioGroupProps },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Enter, Space or Arrow Down", action: "On the trigger, opens the menu." },
    { keys: "Arrow Up and Arrow Down", action: "Move between items." },
    { keys: "Arrow Right and Arrow Left", action: "Open and close a submenu." },
    { keys: "Typing", action: "Jumps to the item that starts with the letters typed." },
    { keys: "Enter or Space", action: "Chooses the item." },
    { keys: "Escape", action: "Closes the menu." },
  ],
  accessibility:
    "Read as a menu of menu items. Checkbox and radio items say whether they're checked. Name the trigger with its text or an aria-label. Use MenuLinkItem for an item that goes to another page.",
  motion: "The menu fades and scales in over 150 ms; with reduced motion it appears at once.",
  variables: [
    {
      name: "--glowyx-menu-radius",
      type: "radius",
      default: "var(--glowyx-radius-popup, var(--radius))",
      description: "The corner.",
      part: "menu-content",
    },
    {
      name: "--glowyx-menu-width",
      default: "8rem",
      description: "The least width.",
      part: "menu-content",
    },
    {
      name: "--glowyx-menu-item-height",
      default: "revert-layer",
      description: "The least height of a row; by itself a row is as high as its text.",
      part: "menu-item",
    },
    {
      name: "--glowyx-menu-item-pad",
      default: "0.5rem",
      description: "The space at the sides of a row.",
      part: "menu-item",
    },
    {
      name: "--glowyx-menu-item-radius",
      type: "radius",
      default: "var(--glowyx-radius-item, calc(var(--radius) * 0.75))",
      description: "The corner of a row.",
      part: "menu-item",
    },
  ],
} as const satisfies Item;
