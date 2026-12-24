import type { ContextMenuContentProps, ContextMenuProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { alignRow, collisionPaddingRow, containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const contextMenuProps: PropDocs<Pick<ContextMenuProps, "open" | "defaultOpen" | "onOpenChange">> =
  {
    open: {
      type: "boolean",
      description: "Whether the menu is open. Use with onOpenChange to control it.",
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
  };

const contextMenuContentProps: PropDocs<
  Pick<ContextMenuContentProps, "side" | "align" | "collisionPadding" | "container">
> = {
  side: sideRow("the menu", "the pointer"),
  align: alignRow("the menu", "the pointer", '"start"'),
  collisionPadding: collisionPaddingRow("the menu"),
  container: containerRow("the menu"),
};

export default {
  kind: "component",
  id: "context-menu",
  title: "Context Menu",
  description: "A menu of actions that opens at the pointer on right-click or long press.",
  category: "overlays",
  keywords: ["right-click menu", "right click", "long press", "actions"],
  needs: ["menu"],
  imports: ["ContextMenu", "ContextMenuContent", "ContextMenuTrigger", "MenuItem", "MenuSeparator"],
  usage:
    'export function FileCard() {\n  return (\n    <ContextMenu>\n      <ContextMenuTrigger className="rounded-lg border p-6">Q3 report.pdf</ContextMenuTrigger>\n      <ContextMenuContent>\n        <MenuItem>Open</MenuItem>\n        <MenuItem>Rename</MenuItem>\n        <MenuSeparator />\n        <MenuItem variant="destructive">Delete</MenuItem>\n      </ContextMenuContent>\n    </ContextMenu>\n  );\n}',
  examples: ["context-menu-basic"],
  props: [
    {
      component: "ContextMenu",
      rows: contextMenuProps,
      inherits: {
        text: "For the other props of Context Menu and its parts, see",
        label: "Base UI Context Menu",
        href: baseUi("context-menu"),
      },
    },
    {
      component: "ContextMenuContent",
      rows: contextMenuContentProps,
      inherits: {
        text: "Its items are Menu's parts (MenuItem, MenuCheckboxItem, MenuSub…), and a MenuGroupLabel must sit inside a MenuGroup here too. Their props are on",
        label: "the Menu page",
        href: "../menu/",
      },
    },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Arrow Up and Arrow Down", action: "Move between items." },
    { keys: "Enter or Space", action: "Chooses the item." },
    { keys: "Escape", action: "Closes the menu." },
  ],
  accessibility:
    "A context menu is an extra path. Keyboard and touch users may never find it, so put each of its actions somewhere visible too, such as a Menu on a button.",
  motion: "The menu fades and scales in over 150 ms; with reduced motion it appears at once.",
} as const satisfies Item;
