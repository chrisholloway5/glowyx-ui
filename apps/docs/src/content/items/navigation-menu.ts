import type {
  NavigationMenuContentOwnProps,
  NavigationMenuItemOwnProps,
  NavigationMenuLinkOwnProps,
  NavigationMenuOwnProps,
  NavigationMenuPanelLinkOwnProps,
  NavigationMenuProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const menuProps: PropDocs<NavigationMenuOwnProps & Pick<NavigationMenuProps, "container">> = {
  label: {
    type: "string",
    description:
      'The name of the landmark, such as "Main". Screen readers list it beside the page\'s others.',
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each link finds out from it whether it is the current one. Of several that fit, the one with the longest address wins. The trigger whose panel holds it is marked too.",
  },
  variant: {
    type: '"soft" | "line" | "plain"',
    default: '"soft"',
    description:
      "How a word of the bar answers the pointer: soft gets a fill, line a line below it, plain darker text only, as the links of a Navbar.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The least height of a word: 32, 36 or 40px, and 44px under a finger.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description:
      "Where a panel stands under its trigger. It moves over where it would come too near to the window's edge.",
  },
  openOn: {
    type: '"hover" | "click"',
    default: '"hover"',
    description:
      "hover opens a panel for a mouse that rests on its trigger, click only when it is pressed. A finger and a pen always press.",
  },
  panel: {
    type: '"own" | "shared"',
    default: '"shared"',
    description:
      "shared is one panel that glides from trigger to trigger and changes its size. own is one for each, which is there at once.",
  },
  value: {
    type: "string | null",
    description:
      "The value of the item whose panel is open. Use with onValueChange to control it. An item without room opens More.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The value of the item whose panel is open at first.",
  },
  onValueChange: {
    type: "(value: string | null, details) => void",
    description:
      'Called when a panel opens or closes. details.reason says why, such as "link-press", and details.cancel() leaves things as they are. The panel of More has the value "more".',
  },
  delay: {
    type: "number",
    default: "80",
    description: "How long the mouse rests on a trigger before its panel opens, in ms.",
  },
  closeDelay: {
    type: "number",
    default: "200",
    description: "How long a panel stays that the mouse has left, in ms.",
  },
  sideOffset: {
    type: "number",
    default: "8",
    description: "The gap between a trigger and its panel, in px.",
  },
  moreLabel: {
    type: "ReactNode",
    default: '"More"',
    description: "What the word says that opens the items without room.",
  },
  container: containerRow("the open panel"),
};

const itemProps: PropDocs<NavigationMenuItemOwnProps> = {
  value: {
    type: "string",
    description: "What the menu's value calls it. By default it has an id of its own.",
  },
};

const contentProps: PropDocs<NavigationMenuContentOwnProps> = {
  columns: {
    type: "1 | 2 | 3",
    default: "1",
    description:
      "How many links stand beside each other: a panel of 20, 34 or 48rem. In a narrow window there are fewer.",
  },
  width: {
    type: '"content" | "bar" | "screen"',
    default: '"content"',
    description:
      "content is as wide as its columns and stands under its trigger. bar is as wide as the header around the menu, and screen goes across the window: both stand under that header, with as many links beside each other as fit.",
  },
};

const linkProps: PropDocs<NavigationMenuLinkOwnProps> = {
  current: {
    type: "boolean",
    description: "Whether it is the current page. It wins over the menu's path.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too, exact takes only itself. A link to / is always exact.",
  },
};

const panelLinkProps: PropDocs<NavigationMenuPanelLinkOwnProps> = {
  title: { type: "ReactNode", description: "What it is called." },
  description: {
    type: "ReactNode",
    description: "One line about it. Screen readers read it after the name.",
  },
  icon: {
    type: "ReactNode",
    description: "A picture before the text, hidden from screen readers.",
  },
  ...linkProps,
};

export default {
  kind: "component",
  id: "navigation-menu",
  title: "Navigation Menu",
  description: "A row of links for a website, some of which open a panel with more links.",
  category: "navigation",
  keywords: [
    "website menu",
    "dropdown navigation",
    "flyout menu",
    "header links",
    "site navigation",
    "hover menu",
  ],
  imports: [
    "NavigationMenu",
    "NavigationMenuContent",
    "NavigationMenuItem",
    "NavigationMenuLink",
    "NavigationMenuList",
    "NavigationMenuPanelLink",
    "NavigationMenuTrigger",
  ],
  usage:
    'export function MainMenu({ path }: { path: string }) {\n  return (\n    <NavigationMenu label="Main" path={path}>\n      <NavigationMenuList>\n        <NavigationMenuItem>\n          <NavigationMenuTrigger>Courses</NavigationMenuTrigger>\n          <NavigationMenuContent>\n            <NavigationMenuPanelLink\n              href="/courses/evening"\n              title="In the evening"\n              description="Two hours a week."\n            />\n            <NavigationMenuPanelLink\n              href="/courses/weekend"\n              title="At the weekend"\n              description="Two full days."\n            />\n          </NavigationMenuContent>\n        </NavigationMenuItem>\n        <NavigationMenuItem>\n          <NavigationMenuLink href="/prices">Prices</NavigationMenuLink>\n        </NavigationMenuItem>\n      </NavigationMenuList>\n    </NavigationMenu>\n  );\n}',
  examples: [
    "navigation-menu-basic",
    "navigation-menu-rich-panel",
    "navigation-menu-header",
    "navigation-menu-current",
    "navigation-menu-click-only",
    "navigation-menu-many",
  ],
  exampleTitles: {
    "navigation-menu-rich-panel": "Icons, two columns and a last row",
    "navigation-menu-header": "In a header, with a menu for phones",
    "navigation-menu-current": "The current page, with your router's link",
    "navigation-menu-click-only": "Opens on a click only",
    "navigation-menu-many": "More items than there is room",
  },
  notes: [
    {
      id: "link-or-trigger",
      title: "A link or a trigger, never both",
      text: "A word either goes to a page or opens a panel. One that does both leaves people guessing, and a finger can't hover. Where a group has a page of its own, make that the first link in its panel.",
    },
    {
      id: "in-a-navbar",
      title: "In a Navbar",
      text: "Put it into a `NavbarContent` without a `label`: the menu is the landmark itself. Give the `path` to the menu, as it doesn't take it from the Navbar.",
      code: '<NavbarContent align="center" showFrom="md">\n  <NavigationMenu label="Main" path={path}>…</NavigationMenu>\n</NavbarContent>',
    },
    {
      id: "on-a-phone",
      title: "On a phone",
      text: "A row of words has no room there. Show a Mobile Nav with the same data in its place: `showFrom` of the Navbar and `hideFrom` of its button go by CSS, so a phone never shows the row first.",
    },
    {
      id: "without-room",
      title: "Items without room",
      text: "Those that don't fit go to a last word, More. In its panel a trigger is a heading with its links below, and links have their names only. The row grows and shrinks with its box: where that is only as wide as what is in it, give it `grow`.",
    },
    {
      id: "your-own-panel",
      title: "Something else in a panel",
      text: 'Panel links that follow each other become one list. Anything between them goes from edge to edge and brings its own padding: a heading, a picture, a last row. Every link in there closes the panel, a plain one too. Give a picture `loading="lazy"`, since closed panels are part of the page.',
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to the part itself.",
      code: '<NavigationMenuPanelLink href="/courses" title="Courses" render={<Link href="/courses" />} />',
    },
  ],
  props: [
    {
      component: "NavigationMenu",
      rows: menuProps,
      inherits: everyPropOf("navigation-menu", "Base UI Navigation Menu"),
    },
    { component: "NavigationMenuItem", rows: itemProps },
    { component: "NavigationMenuContent", rows: contentProps },
    { component: "NavigationMenuPanelLink", rows: panelLinkProps },
    { component: "NavigationMenuLink", rows: linkProps },
  ],
  // The place of a panel and whether it is shared only show while it is open.
  variants: {
    axes: {
      variant: ["soft", "line", "plain"],
      size: ["sm", "md", "lg"],
      current: ["link", "panel"],
    },
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes through the bar word by word, and through an open panel after its trigger.",
    },
    {
      keys: "Enter, Space or Arrow Down on a trigger",
      action: "Opens its panel. Arrow Down again goes to the first link in it.",
    },
    { keys: "Arrow Left or Arrow Right", action: "Moves along the bar." },
    { keys: "Arrow keys in a panel", action: "Move from link to link." },
    { keys: "Escape", action: "Closes the panel and goes back to its trigger." },
  ],
  accessibility:
    "A nav with your label, with a list of links and of buttons that open and close a panel (aria-expanded). It isn't a menu to screen readers, which would promise keys that links don't need. The current link has aria-current=\"page\"; a trigger whose panel holds it has the line only. The links of closed panels are in the server's HTML, hidden from Tab and from screen readers. A description isn't part of a link's name. A tap opens a panel once and it stays; a panel that hovering has opened stays after a press on its trigger. Where people read from right to left, the arrow keys turn when the app says so with DirectionProvider. In forced colours the current link is drawn as a selection.",
  motion:
    "A panel fades in, glides to the next trigger and changes its size in 200 ms while its links slide over. The line below the current word glides to the new one. With reduced motion all of it happens at once.",
  size: {
    limit: 5_700,
    why: "Seven parts, one panel that is shared or many, what has no room under More, the marks of the current page, and links to a place on the page.",
  },
  variables: [
    {
      name: "--glowyx-navigation-menu-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line under the current link.",
      part: "navigation-menu-mark",
    },
  ],
} as const satisfies Item;
