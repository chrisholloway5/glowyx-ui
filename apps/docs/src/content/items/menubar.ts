import type { MenubarOwnProps, MenubarProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const menubarProps = {
  label: {
    type: "string",
    description: 'Accessible name of the bar, such as "Document".',
  },
  variant: {
    type: '"plain" | "framed"',
    default: '"plain"',
    description: "Framed draws a hairline around the bar.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of a word: 28 or 32px.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Upright, the up and down arrow keys go along the bar, and its menus open beside it.",
  },
  overflow: {
    type: '"menu" | "scroll"',
    default: '"menu"',
    description:
      "What a bar does that has no room for all its words: the last ones move into a menu of their own, or it scrolls. An upright bar does neither.",
  },
  moreLabel: {
    type: "ReactNode",
    default: '"More"',
    description: "The word for the menu that holds what has no room.",
  },
  loopFocus: {
    type: "boolean",
    default: "true",
    description: "Whether the arrow keys go on from the last word to the first.",
  },
  modal: {
    type: "boolean",
    default: "true",
    description: "Whether the page behind stays still while a menu is open.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts the whole bar out of use." },
} satisfies PropDocs<MenubarOwnProps> & Partial<PropDocs<MenubarProps>>;

export default {
  kind: "component",
  id: "menubar",
  title: "Menubar",
  description: "File, Edit, View: a row of menus for apps that work like a desktop program.",
  category: "navigation",
  keywords: ["menu bar", "application menu", "file edit view", "desktop menu", "toolbar menus"],
  needs: ["menu"],
  imports: ["Menubar", "MenubarMenu", "MenubarTrigger", "MenuContent", "MenuItem", "MenuShortcut"],
  usage:
    'export function DocumentMenus() {\n  return (\n    <Menubar label="Document">\n      <MenubarMenu>\n        <MenubarTrigger>File</MenubarTrigger>\n        <MenuContent>\n          <MenuItem>\n            New <MenuShortcut>Ctrl+N</MenuShortcut>\n          </MenuItem>\n          <MenuItem>Open</MenuItem>\n        </MenuContent>\n      </MenubarMenu>\n      <MenubarMenu>\n        <MenubarTrigger>Edit</MenubarTrigger>\n        <MenuContent>\n          <MenuItem>Undo</MenuItem>\n        </MenuContent>\n      </MenubarMenu>\n    </Menubar>\n  );\n}',
  examples: ["menubar-basic", "menubar-checks", "menubar-narrow"],
  picture: { press: "File" },
  notes: [
    {
      id: "not-for-websites",
      title: "Not for the pages of a website",
      text: "A menubar holds commands. To screen readers it is the menu of a program: links in it lose their list, the arrow keys replace Tab, and people wait for commands that aren't there. For the pages of a site, put links in a `nav`.",
    },
    {
      id: "inside",
      title: "What goes inside",
      text: "Only the bar and its words are new. All in a menu comes from Menu: items, checks, choices, groups and submenus. A menu may come from a component of your own, one menu for each component.",
    },
    {
      id: "shortcuts",
      title: "Shortcuts",
      text: "`MenuShortcut` only writes the keys. Listen for them yourself, and leave Alt alone: browsers and screen readers use it.",
    },
  ],
  props: [
    {
      component: "Menubar",
      rows: menubarProps,
      inherits: everyPropOf("menubar", "Base UI Menubar"),
    },
    {
      component: "MenubarMenu",
      rows: {
        open: {
          type: "boolean",
          description: "Whether this menu is open. Use with onOpenChange to control it.",
        },
        onOpenChange: {
          type: "(open: boolean, details) => void",
          description: "Called when it opens or closes.",
        },
      },
      inherits: {
        text: "Takes the props of Menu, a",
        label: "Base UI Menu Root",
        href: baseUi("menu"),
      },
    },
    {
      component: "MenubarTrigger",
      rows: {
        disabled: {
          type: "boolean",
          default: "false",
          description: "Puts this one menu out of use.",
        },
      },
      inherits: everyPropOf("menu", "Base UI Menu Trigger"),
    },
  ],
  variants: {
    axes: {
      variant: ["plain", "framed"],
      size: ["sm", "md"],
      orientation: ["horizontal", "vertical"],
      state: ["default", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the bar, which is one stop, and on from it." },
    {
      keys: "Arrow Left or Arrow Right",
      action: "Moves along the bar. With a menu open, opens the one beside it.",
    },
    { keys: "Home or End", action: "Moves to the first or the last word." },
    { keys: "Letters", action: "Move to the next word that begins with one." },
    { keys: "Enter, Space or Arrow Down", action: "Opens the menu at its first item." },
    {
      keys: "Arrow Right or Arrow Left in a submenu",
      action: "Opens it or leaves it. From its last level, Arrow Right goes on along the bar.",
    },
    { keys: "Escape", action: "Closes one level and goes back to what opened it." },
  ],
  accessibility:
    "The bar has the role menubar with your label and is one Tab stop. In an upright bar, Arrow Up and Arrow Down go along it and Arrow Right opens a menu. Where people read from right to left, Left and Right swap when the app says so with DirectionProvider. Menus that move under More become submenus with the same items, and a word that has the focus then hands it to More. A menu whose items are all out of use still opens, so that people can see what there is.",
  motion: "Menus fade in over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-menubar-height",
      default: "2.5rem",
      description: "The height of a button of a bar that lies.",
      part: "menubar-trigger",
    },
    {
      name: "--glowyx-menubar-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a `framed` bar.",
    },
  ],
} as const satisfies Item;
