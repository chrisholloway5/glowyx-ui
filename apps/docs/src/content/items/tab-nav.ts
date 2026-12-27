import type {
  TabNavCountOwnProps,
  TabNavLabels,
  TabNavLinkOwnProps,
  TabNavOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const navProps: PropDocs<TabNavOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. The name of the landmark, such as "Project". Leave out the word navigation: a screen reader adds it.',
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each link finds out from it whether it is the current one. Of several that fit, the one with the longest address wins.",
  },
  spy: {
    type: "readonly string[]",
    description:
      "For links to the sections of one long page: the ids of the sections, in their order. The link to the one that people are reading is then the current one.",
  },
  variant: {
    type: '"line" | "pill" | "ghost"',
    default: '"line"',
    description:
      "line underlines the current link on a thin line, pill raises it on a grey track as Tabs does, ghost fills it and has no track.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px. Under a finger every link is at least 44px high.",
  },
  overflow: {
    type: '"scroll" | "menu"',
    default: '"scroll"',
    description:
      "What happens to links without room: scroll lets the row scroll and fades the edge where more follows, menu puts the last ones in a menu. The current link always keeps its place in the row.",
  },
  fullWidth: {
    type: "boolean",
    default: "false",
    description:
      "Shares the whole width out among the links. Once some are in the menu, the others keep their own width and stand spread over the row.",
  },
  labels: {
    type: "Partial<TabNavLabels>",
    description: 'The words that it writes itself with overflow="menu". See below.',
  },
};

const linkProps: PropDocs<TabNavLinkOwnProps> = {
  current: {
    type: "boolean",
    description: "Whether it is the current page. It wins over the row's path.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too: /team on /team/3, never on /teams. exact takes only itself.",
  },
  icon: { type: "ReactNode", description: "Stands before the text, hidden from screen readers." },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      'Dims the link and takes it out of use: a plain <a> with no href, role="link" and aria-disabled="true". It then ignores render and onClick.',
  },
};

const countProps: PropDocs<TabNavCountOwnProps> = {
  value: { type: "number | null", description: "Required. The count. 0 is shown and null isn't." },
  max: {
    type: "number",
    default: "99",
    description: "The highest number that is written out. Above it stands 99+, read out in full.",
  },
  label: {
    type: "string",
    description:
      'What a screen reader reads for it, such as "12 open". By default the count in full.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language that the number is written in. By default the visitor's.",
  },
};

const labels: PropDocs<TabNavLabels> = {
  more: {
    type: "string",
    default: '"More"',
    description: "What the button says that opens the links without room.",
  },
  moreName: {
    type: "(count: number) => string",
    default: '"More, 3 pages"',
    description:
      "Its name for screen readers. Begin it with the word on the button, which people say to press it by voice.",
  },
};

export default {
  kind: "component",
  id: "tab-nav",
  title: "Tab Nav",
  description:
    "Links that look like tabs, for the pages of one thing: overview, activity, settings.",
  category: "navigation",
  keywords: [
    "tabs",
    "sub navigation",
    "secondary navigation",
    "link tabs",
    "underline",
    "jump links",
  ],
  imports: ["TabNav", "TabNavLink"],
  usage:
    'export function ProjectPages({ path }: { path: string }) {\n  return (\n    <TabNav label="Project" path={path}>\n      <TabNavLink href="/project">Overview</TabNavLink>\n      <TabNavLink href="/project/activity">Activity</TabNavLink>\n      <TabNavLink href="/project/settings">Settings</TabNavLink>\n    </TabNav>\n  );\n}',
  examples: [
    "tab-nav-basic",
    "tab-nav-counts",
    "tab-nav-menu",
    "tab-nav-sections",
    "tab-nav-router",
  ],
  exampleTitles: {
    "tab-nav-menu": "The rest in a menu",
    "tab-nav-sections": "Sections of a long page",
    "tab-nav-router": "With a router",
  },
  notes: [
    {
      id: "tabs-or-links",
      title: "Tab Nav or Tabs",
      text: "Take Tab Nav when each entry has an address: people can then open one in a new tab, share it and go back. Take Tabs when they only swap what is shown in one place of a page. The two look alike with the variant pill.",
    },
    {
      id: "current-page",
      title: "The current page",
      text: "Give the row the `path` and it marks one link, also on the pages under it. An overview at `/project` isn't current on `/project/settings` when both are in the row, in the server's HTML too. For that the links have to stand straight in the row: with a component of yours around each link, the server marks both for a moment. Give the overview `match=\"exact\"` then.",
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to TabNavLink itself: that is how it finds out whether it is current.",
      code: '<TabNavLink href="/project" render={<Link href="/project" />}>\n  Overview\n</TabNavLink>',
    },
    {
      id: "sections",
      title: "Sections of a page",
      text: "With `spy`, links lead to `#id` and the one to the section in view is marked. When the row sticks to the top of the page, give the sections a `scroll-margin-top` of its height, or their headings end up under it.",
    },
  ],
  props: [
    { component: "TabNav", rows: navProps, inherits: partsNote },
    { component: "TabNavLink", rows: linkProps },
    { component: "TabNavCount", rows: countProps },
    { component: "TabNavLabels", rows: labels },
  ],
  size: {
    limit: 3_900,
    why: "It is a row that scrolls and a row with a menu, and each link is drawn in both.",
  },
  variants: {
    axes: {
      variant: ["line", "pill", "ghost"],
      size: ["sm", "md", "lg"],
      overflow: ["scroll", "menu"],
      state: ["default", "current", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the links, one by one, as on any page." },
    { keys: "Enter", action: "Follows a link." },
    { keys: "Enter or Space", action: "On More: opens the menu." },
    { keys: "Up and Down arrows", action: "In the menu: go through its links." },
    { keys: "Escape", action: "Closes the menu, and the focus returns to More." },
  ],
  accessibility:
    'A nav with a name and a list of links, one of them with aria-current="page", or "location" with spy. It never has the roles of tabs, which would promise panels that aren\'t there and arrow keys that links don\'t have. The current link differs by its line as well as by its colour, in forced colours too. A row that scrolls brings the current link into view by itself and never moves the page. A count is part of the link\'s name: "Open, 12".',
  motion:
    "The mark slides to the new link over 200 ms when the row stays in the page; after a full load it is simply there. With reduced motion it never slides, and the row jumps instead of scrolling.",
  variables: [
    {
      name: "--glowyx-tab-nav-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner of a pill, and of the track round all of them.",
      part: ["tab-nav-list", "tab-nav-link", "tab-nav-more"],
    },
    {
      name: "--glowyx-tab-nav-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line under the current link.",
      part: "tab-nav-mark",
    },
  ],
} as const satisfies Item;
