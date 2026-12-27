import type { NavRailItemOwnProps, NavRailOwnProps, NavRailPanelOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const railProps: PropDocs<NavRailOwnProps> = {
  label: {
    type: "string",
    default: '"Main"',
    description: "The name of the navigation, and of the drawer on a phone.",
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Items find out from it whether they are the current one, and an area whose value is an address shows its panel. Of several that fit, the longest wins.",
  },
  value: {
    type: "string | null",
    description: "The area whose panel shows, when you hold that yourself. null for none.",
  },
  defaultValue: {
    type: "string | null",
    description: "The area whose panel shows at first, where path doesn't tell.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description:
      "Called with the value of the area that somebody chose. It isn't called when the area changes with path.",
  },
  labels: {
    type: '"always" | "tooltip"',
    default: '"always"',
    description:
      "always has the names below the icons, tooltip shows them beside the pointer. Screen readers read them either way.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "How wide the column of icons is: 4rem or 5rem.",
  },
  side: {
    type: '"start" | "end"',
    default: '"start"',
    description: "The side of the page it stands at. In right-to-left text, start is on the right.",
  },
  panelOpen: {
    type: "boolean",
    description: "Whether the second column is there, when you hold that yourself.",
  },
  defaultPanelOpen: {
    type: "boolean",
    default: "true",
    description: "Whether the second column is there at first.",
  },
  onPanelOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when somebody folds the second column or brings it back.",
  },
  panelWidth: {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it is the type as TypeScript writes it
    type: "`${number}rem`",
    default: '"15rem"',
    description: "How wide the second column is, in rem. All areas share it.",
  },
  resizable: {
    type: "boolean",
    default: "false",
    description:
      "Whether people can drag the edge of the second column. The saveAs of the SidebarProvider remembers the width.",
  },
  resizeLabel: {
    type: "string",
    default: '"Resize panel"',
    description: "What dragging that edge does, for screen readers.",
  },
  phone: {
    type: '"drawer" | "bottom"',
    default: '"drawer"',
    description:
      "What it is in a narrow window. drawer is opened by a SidebarTrigger. bottom adds a Bottom Nav with its items, and those with a panel open the drawer.",
  },
  drawerBelow: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "Below which width of the window that is: md is 48rem, lg 64rem.",
  },
  name: {
    type: "string",
    default: '"main"',
    description: "Tells several sidebars of one page apart, as Sidebar has it.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: 'With phone="bottom", the element that scrolls, when it isn\'t the page.',
  },
};

const itemProps: PropDocs<NavRailItemOwnProps> = {
  label: {
    type: "string",
    description:
      "Its name, short enough for two lines. A longer one is cut, and whole in a tooltip.",
  },
  icon: {
    type: "ReactNode",
    description:
      "Its icon, hidden from screen readers. Without one it shows the first two letters of its name.",
  },
  href: { type: "string", description: "Its address, which makes it a link." },
  value: {
    type: "string",
    description:
      "The area it stands for. It is then a button that shows the NavRailPanel with the same value, such as /mail, which also finds the area from path, or any word.",
  },
  current: {
    type: "boolean",
    description: "Whether the page belongs to it. It wins over the rail's path.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too, exact takes only itself.",
  },
  badge: {
    type: "number | boolean | null",
    description: "A count, written up to 99+, or true for a dot. 0 and null show nothing.",
  },
  badgeLabel: {
    type: "string",
    default: '"4 new", or "new" for a dot',
    description: "What a screen reader reads for the badge.",
  },
};

const panelProps: PropDocs<NavRailPanelOwnProps> = {
  value: {
    type: "string",
    description: "The area it belongs to: the value of its NavRailItem.",
  },
  label: {
    type: "string",
    description: "Its name for screen readers, and its title.",
  },
  title: {
    type: "ReactNode",
    default: "label",
    description: "What stands above it. null leaves the row out.",
  },
  actions: {
    type: "ReactNode",
    description: "What stands at the end of the title's row, such as a button for something new.",
  },
};

export default {
  kind: "component",
  id: "nav-rail",
  title: "Nav Rail",
  description: "A slim column of icons with short names, with a second column for the chosen area.",
  category: "navigation",
  keywords: [
    "icon sidebar",
    "activity bar",
    "side rail",
    "two-column navigation",
    "double sidebar",
    "tool strip",
    "app areas",
  ],
  imports: [
    "NavList",
    "NavListItem",
    "NavListLink",
    "NavRail",
    "NavRailContent",
    "NavRailItem",
    "NavRailPanel",
    "SidebarProvider",
  ],
  usageImports: [{ from: "lucide-react", names: ["House", "Mail"] }],
  usage:
    'export function Layout({ path, children }: { path: string; children: React.ReactNode }) {\n  return (\n    <SidebarProvider>\n      <NavRail path={path}>\n        <NavRailContent>\n          <NavRailItem href="/home" label="Home" icon={<House />} />\n          <NavRailItem value="/mail" label="Mail" icon={<Mail />} />\n        </NavRailContent>\n        <NavRailPanel value="/mail" label="Mail">\n          <NavList label="Mail" path={path}>\n            <NavListItem>\n              <NavListLink href="/mail/inbox">Inbox</NavListLink>\n            </NavListItem>\n          </NavList>\n        </NavRailPanel>\n      </NavRail>\n      <main className="min-w-0 flex-1">{children}</main>\n    </SidebarProvider>\n  );\n}',
  examples: [
    "nav-rail-basic",
    "nav-rail-two-columns",
    "nav-rail-phone",
    "nav-rail-logo-and-account",
    "nav-rail-tools",
  ],
  picture: { example: "nav-rail-two-columns", window: 800 },
  exampleTitles: {
    "nav-rail-basic": "Five areas",
    "nav-rail-two-columns": "A second column for each area",
    "nav-rail-phone": "A bar at the bottom of a phone",
    "nav-rail-logo-and-account": "Logo, account and names in tooltips",
    "nav-rail-tools": "Tools beside an editor",
  },
  notes: [
    {
      id: "when",
      title: "When to take it",
      text: "It is for a product with several areas, each with pages of its own. For one list of pages take Sidebar, which folds to icons too.",
    },
    {
      id: "where",
      title: "Where it stands",
      text: "It is a Sidebar inside, so it goes where one goes: into a SidebarProvider beside your `main`, or into the body of an App Shell. In a narrow window it is that drawer, and a `SidebarTrigger` opens it. Put it in the layout around all pages, or a folded column is forgotten at each one.",
    },
    {
      id: "areas",
      title: "Areas and their panels",
      text: "An item with an `href` is a link. One with a `value` is a button that shows the `NavRailPanel` with that value, without leaving the page, and folds it when it is pressed again. Give an area its address as `value`, and `path` finds it: `/mail` shows its panel on `/mail/inbox`. What somebody looked into is given up when the page changes. Write the panels straight into the NavRail, and the server's page already has the second column.",
    },
    {
      id: "panels-stay",
      title: "All panels stay in the page",
      text: "So each keeps its place in the scrolling, its open branches and what was typed. For one with a long list, load that list when `onValueChange` first names its area.",
    },
    {
      id: "phones",
      title: 'The bar with phone="bottom"',
      text: "It draws the items a second time as a Bottom Nav, so keep to five, and put nothing but its own parts into the NavRail. The header and the footer aren't in the bar: leave a `SidebarTrigger` on the page for them. The bar lies over the page, so give your `main` room for it at its end.",
      code: '<main className="pb-(--glowyx-inset-bottom)">…</main>',
    },
    {
      id: "tools",
      title: "As a strip of tools",
      text: 'With `side="end"`, put it after your `main`. Items whose `value` is a word and not an address open panels such as comments and history. `defaultPanelOpen={false}` starts with the icons alone.',
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to NavRailItem itself.",
      code: '<NavRailItem\n  href="/home"\n  label="Home"\n  icon={<House />}\n  render={<Link href="/home" />}\n/>',
    },
  ],
  props: [
    { component: "NavRail", rows: railProps, inherits: partsNote },
    { component: "NavRailItem", rows: itemProps },
    { component: "NavRailPanel", rows: panelProps },
  ],
  size: {
    limit: 4_400,
    why: "Two columns that find their area from the address, the same items once more as a Bottom Nav, and names that are cut and told in tooltips.",
  },
  variants: {
    axes: {
      labels: ["always", "tooltip"],
      size: ["md", "lg"],
      panel: ["open", "folded"],
      side: ["start", "end"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the items one by one, and then through the panel." },
    { keys: "Enter", action: "Follows a link, or shows and folds the panel of an area." },
    { keys: "Space", action: "Shows and folds the panel of an area." },
    { keys: "Escape", action: "Closes the drawer." },
    {
      keys: "Arrow keys",
      action: "On the edge of a resizable one: make the second column wider or narrower.",
    },
  ],
  accessibility:
    'The items are a list in a nav with the name `label`. The link of the page has aria-current="page", and the button of the area it belongs to aria-current="true". Buttons say by aria-expanded whether their panel shows. A panel is a region with the name of its area, and one that doesn\'t show can\'t be reached. Names are always there for screen readers: a tooltip only repeats what isn\'t seen, and a badge is read after the name. When a panel goes that has the focus, the focus goes to its item.',
  motion:
    "The second column folds in 200 ms, and what is in it keeps its lines meanwhile. With reduced motion there is none.",
  variables: [
    {
      name: "--glowyx-nav-rail-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line beside the current link, and the tint behind its icon.",
      part: ["nav-rail-mark", "nav-rail-icon"],
    },
  ],
} as const satisfies Item;
