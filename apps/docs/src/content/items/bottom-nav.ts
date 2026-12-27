import type { BottomNavActionOwnProps, BottomNavItemOwnProps, BottomNavOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const navProps: PropDocs<BottomNavOwnProps> = {
  label: {
    type: "string",
    default: '"Main"',
    description:
      "The name of the landmark. Leave out the word navigation: a screen reader adds it.",
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each item with an href finds out from it whether it is the current one. Of several that fit, the one with the longest address wins.",
  },
  value: {
    type: "string | null",
    description: "For an app without addresses: the value of the current item, when you hold it.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The value of the item that is current at first.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the value of the item that somebody chose.",
  },
  onReselect: {
    type: "(event: MouseEvent<HTMLElement>) => void",
    description:
      "Called when somebody presses the current item again, before the page goes to its start. event.preventDefault() keeps the page where it is.",
  },
  variant: {
    type: '"bar" | "floating"',
    default: '"bar"',
    description: "bar goes from edge to edge, floating is a rounded bar above the edge.",
  },
  showLabels: {
    type: '"always" | "current" | "none"',
    default: '"always"',
    description:
      "Which items show their label. People find their way faster with all of them. Screen readers read them in any case.",
  },
  hideFrom: {
    type: '"sm" | "md" | "lg" | null',
    default: '"md"',
    description:
      "The width of the window from which on it isn't there, in CSS, so that a desktop never sees it flash. null keeps it at every width.",
  },
  hideOnScroll: {
    type: "boolean",
    default: "false",
    description:
      "Lets it leave while people scroll towards the end. It comes back when they turn round, at the end of the page, and when the keyboard's focus gets to it.",
  },
  position: {
    type: '"sticky" | "static"',
    default: '"sticky"',
    description: "sticky holds it at the bottom of the screen, static leaves it where it stands.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "The element that scrolls, when it isn't the page. The bar has to be inside it.",
  },
};

const itemProps: PropDocs<BottomNavItemOwnProps> = {
  label: {
    type: "string",
    description:
      "Required. Its name, short enough for one line. Read out also where it isn't shown.",
  },
  icon: { type: "ReactNode", description: "Required. Its icon, hidden from screen readers." },
  currentIcon: {
    type: "ReactNode",
    description: "The icon while it is the current one, such as the filled one. By default icon.",
  },
  href: {
    type: "string",
    description: "Its address. Without one it is a button, and needs a value.",
  },
  value: {
    type: "string",
    description: "What it is known by in the bar's value, in an app without addresses.",
  },
  current: {
    type: "boolean",
    description: "Whether it is the current one. It wins over the bar's path and value.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too, exact takes only itself. A link to / is always exact.",
  },
  badge: {
    type: "number | boolean | null",
    description: "A count, written up to 99+, or true for a dot. 0 and null show nothing.",
  },
  badgeLabel: {
    type: "string",
    default: '"4 new", or "new" for a dot',
    description: "What a screen reader reads for the badge, after the label.",
  },
};

const actionProps: PropDocs<BottomNavActionOwnProps> = {
  label: {
    type: "string",
    description: 'Required. Its name, such as "New entry". It isn\'t shown.',
  },
  icon: { type: "ReactNode", default: "a plus", description: "Its icon." },
};

export default {
  kind: "component",
  id: "bottom-nav",
  title: "Bottom Nav",
  description: "The three to five main places of an app, at the bottom of a phone's screen.",
  category: "navigation",
  keywords: ["bottom navigation", "tab bar", "mobile", "phone", "app bar", "dock"],
  imports: ["BottomNav", "BottomNavItem"],
  usageImports: [{ from: "lucide-react", names: ["House", "Inbox", "UserRound"] }],
  usage:
    'export function Places({ path }: { path: string }) {\n  return (\n    <BottomNav path={path}>\n      <BottomNavItem href="/" label="Home" icon={<House />} />\n      <BottomNavItem href="/inbox" label="Inbox" icon={<Inbox />} badge={4} />\n      <BottomNavItem href="/you" label="You" icon={<UserRound />} />\n    </BottomNav>\n  );\n}',
  examples: ["bottom-nav-basic", "bottom-nav-action", "bottom-nav-badges", "bottom-nav-floating"],
  exampleTitles: {
    "bottom-nav-action": "A button in the middle",
    "bottom-nav-badges": "A count and a dot",
    "bottom-nav-floating": "Floating, and away while people read",
  },
  notes: [
    {
      id: "where-to-put-it",
      title: "Where to put it",
      text: "Last in the element that is as tall as the page. It takes its own room there, so it never covers the end of the page. On a short page it is at the bottom of the screen when that element is a column as tall as the screen, and `main` takes the room that is left.",
      code: '<body className="flex min-h-dvh flex-col">\n  <main className="flex-1">…</main>\n  <BottomNav path={path}>…</BottomNav>\n</body>',
    },
    {
      id: "what-stays-clear",
      title: "What stays clear of it",
      text: "It tells the page its height in the variable `--glowyx-inset-bottom`. Back to Top and all else that uses `edgeInsetStyle` stand above it, and what gets the focus scrolls clear of it. While a phone's keyboard is open it isn't there, since it would lie on the field that people type in.",
    },
    {
      id: "the-current-one-again",
      title: "Pressing the current item",
      text: "It brings the page back to its start, as people know it from their phone. On a page further in, such as `/inbox/12`, it leads to `/inbox` first. `onReselect` hears of it and can prevent it.",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to BottomNavItem itself.",
      code: '<BottomNavItem\n  href="/inbox"\n  label="Inbox"\n  icon={<Inbox />}\n  render={<Link href="/inbox" />}\n/>',
    },
    {
      id: "safe-area",
      title: "The home indicator",
      text: "The bar fills the strip that a phone keeps for its own gestures, once the page asks for it: add `viewport-fit=cover` to the `viewport` meta tag.",
    },
  ],
  props: [
    { component: "BottomNav", rows: navProps, inherits: partsNote },
    { component: "BottomNavItem", rows: itemProps },
    { component: "BottomNavAction", rows: actionProps },
  ],
  size: {
    limit: 3_500,
    why: "Links and buttons, badges, the raised button, the scrolling and the keyboard that it gives way to, and a page that stays still when the keys go into it.",
  },
  picture: { end: true },
  variants: {
    axes: { variant: ["bar", "floating"], showLabels: ["always", "current", "none"] },
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the items, one by one, as on any page." },
    { keys: "Enter", action: "Follows a link, or chooses an item without an address." },
  ],
  accessibility:
    'A nav with a name and a list of links, the current one with aria-current="page". Items without an address are buttons with aria-current="true", never tabs. A badge is part of the name: "Inbox, 4 new". Every item is at least 48px high, and five of them fit a screen 320px wide. The current one differs by the shape behind its icon and by its weight, not only by its colour. A label that has no room on one line, with large text above all, goes on in the next, and the bar grows with it: keep them short.',
  motion:
    "The shape behind the icon glides to the new item over 200 ms, and the bar leaves and comes back in the same time. With reduced motion both happen at once, and the page jumps to its start.",
  variables: [
    {
      name: "--glowyx-bottom-nav-height",
      default: "3.5rem",
      description: "The least height of a tab. On a phone that lies it's less.",
      part: "bottom-nav-item",
    },
    {
      name: "--glowyx-bottom-nav-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.5)",
      description: "The corner of a bar that floats.",
    },
    {
      name: "--glowyx-bottom-nav-width",
      default: "--theme(--container-md)",
      description: "How wide a bar that floats gets.",
    },
    {
      name: "--glowyx-bottom-nav-action-fill",
      type: "color",
      default: "var(--primary)",
      description: "The round button in the middle.",
      part: "bottom-nav-action",
    },
  ],
} as const satisfies Item;
