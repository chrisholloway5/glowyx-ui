import type {
  BreadcrumbsListOwnProps,
  BreadcrumbsMenuOwnProps,
  BreadcrumbsSeparatorOwnProps,
  BreadcrumbsTrailOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const renderLink = {
  type: "(entry) => ReactElement",
  description:
    "Draws an entry with your router's link, which brings the address itself. Without it, entries are plain links.",
};

const size = { type: '"sm" | "md"', default: '"md"', description: "Text of 12 or 14px." };

const mark = {
  type: '"arrow" | "slash" | "dot"',
  default: '"arrow"',
  description: "The mark between two entries.",
};

const trailProps: PropDocs<BreadcrumbsTrailOwnProps> = {
  items: {
    type: "{ label: string, href?: string, icon?: ReactNode }[]",
    description:
      "The pages from the first to the current one. The last is the current page and never a link. With an empty list nothing is drawn.",
  },
  fold: {
    type: '"width" | "count" | "none"',
    default: '"width", or "count" with a max',
    description:
      "When the middle folds into a menu: when there is no room for it, when there are more entries than max, or never. Then a long trail wraps.",
  },
  max: {
    type: "number",
    default: "4",
    description: 'With fold="count", how many entries stay. The least is 3.',
  },
  phone: {
    type: '"parent" | "scroll" | "fold"',
    default: '"parent"',
    description:
      "What a window under 640px shows: only a link back to the page above, the whole trail in a row that scrolls, or what fits, with the rest in the menu.",
  },
  separator: mark,
  size,
  renderLink,
  structuredData: {
    type: "boolean | string",
    default: "false",
    description:
      "Adds the trail as data for search engines (JSON-LD). It needs whole addresses: pass your site's, such as \"https://example.com\", or true when each href is whole already. While one isn't, no data is written.",
  },
  moreLabel: {
    type: "string",
    default: '"More pages"',
    description: "Accessible name of the button that opens the folded entries.",
  },
  backLabel: {
    type: "string | ((page: string) => string)",
    default: '"Back to" and the page',
    description: "The text of the link back on a phone.",
  },
};

const menuProps: PropDocs<BreadcrumbsMenuOwnProps> = {
  items: {
    type: "{ label: string, href?: string, icon?: ReactNode, current?: boolean }[]",
    description:
      "The pages in the menu, from top to bottom. current puts a check at one. Without an href an entry is greyed.",
  },
  label: {
    type: "string",
    default: '"More pages"',
    description: "Accessible name of the button, read after any text in it.",
  },
  renderLink,
};

const listProps: PropDocs<BreadcrumbsListOwnProps> = { size };
const separatorProps: PropDocs<BreadcrumbsSeparatorOwnProps> = { variant: mark };

export default {
  kind: "component",
  id: "breadcrumbs-menu",
  title: "Breadcrumbs Menu",
  description: "A trail that folds its middle into a menu when there is no room, and fits a phone.",
  category: "navigation",
  keywords: [
    "collapsed breadcrumbs",
    "responsive breadcrumbs",
    "breadcrumb dropdown",
    "back link",
    "breadcrumb structured data",
    "project switcher",
  ],
  imports: ["BreadcrumbsTrail"],
  usage:
    'export function Trail() {\n  return (\n    <BreadcrumbsTrail\n      items={[\n        { label: "Shop", href: "/shop/" },\n        { label: "Kitchen", href: "/shop/kitchen/" },\n        { label: "Pans", href: "/shop/kitchen/pans/" },\n        { label: "Iron pan" },\n      ]}\n    />\n  );\n}',
  examples: [
    "breadcrumbs-menu-fold",
    "breadcrumbs-menu-phone",
    "breadcrumbs-menu-siblings",
    "breadcrumbs-menu-from-data",
  ],
  picture: { example: "breadcrumbs-menu-siblings", press: "Other projects" },
  exampleTitles: { "breadcrumbs-menu-from-data": "With a router's link" },
  notes: [
    {
      id: "which-one",
      title: "A trail from data or by hand",
      text: "`BreadcrumbsTrail` draws a whole trail from a list and folds it. To put something else into a trail, compose the parts of Breadcrumbs and use `BreadcrumbsMenu` in a `BreadcrumbsItem`, as in the example with the other projects.",
    },
    {
      id: "what-folds",
      title: "What folds",
      text: "The first page, the page above and the current page always stay. The others go into the menu one by one, and come back when there is room. When even the three don't fit, their names are cut short: the page above first, the current one last. The whole name is in a `title`. The server sends the whole trail, so search engines find every link.",
    },
    {
      id: "router",
      title: "With a router",
      text: "Pass your router's link in `renderLink`. In Next.js the component that does so needs `\"use client\"`, because a server component can't hand on a function.",
      code: '<BreadcrumbsTrail items={trail} renderLink={({ href }) => <Link href={href ?? "/"} />} />',
    },
  ],
  props: [
    { component: "BreadcrumbsTrail", rows: trailProps, inherits: renderNote("nav") },
    {
      component: "BreadcrumbsMenu",
      rows: menuProps,
      inherits: {
        text: "Also takes every prop of the button, a",
        label: "Base UI Menu Trigger",
        href: baseUi("menu"),
      },
    },
    { component: "BreadcrumbsList", rows: listProps },
    { component: "BreadcrumbsSeparator", rows: separatorProps },
  ],
  // Without phone, which looks the same until the window is narrow.
  variants: {
    axes: {
      separator: ["arrow", "slash", "dot"],
      size: ["sm", "md"],
      fold: ["width", "count", "none"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves between the links and the button of the menu." },
    { keys: "Enter, Space or Arrow Down", action: "On the button, opens the menu." },
    { keys: "Arrow keys", action: "Move in the menu." },
    { keys: "Enter", action: "Goes to the page." },
    { keys: "Escape", action: "Closes the menu and goes back to the button." },
  ],
  accessibility:
    'The trail is a navigation landmark with an ordered list, and the current page has aria-current. The fold is a real button named "More pages". Its entries are links in a menu, so they can be opened in a new tab. When a link that has the focus folds away, the focus goes to the button. On a phone the link reads "Back to Orders", and its arrow points the other way where people read from right to left.',
  motion: "The menu fades in over 150 ms; at once with reduced motion. Folding doesn't move.",
} as const satisfies Item;
