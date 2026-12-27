import type {
  AppShellFooterOwnProps,
  AppShellHeaderOwnProps,
  AppShellMainOwnProps,
  AppShellOwnProps,
  SidebarProviderOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shellProps: PropDocs<Omit<AppShellOwnProps, keyof SidebarProviderOwnProps>> = {
  layout: {
    type: '"sidebar-first" | "header-first"',
    default: '"sidebar-first"',
    description:
      "sidebar-first has the sidebars as tall as the window with the header beside them. With header-first the header runs over them.",
  },
  scroll: {
    type: '"page" | "main"',
    default: '"page"',
    description:
      "What scrolls: the whole page, or the main part alone while all else stands still, as in a tool.",
  },
  headerHeight: {
    type: "Responsive<Space>",
    default: "14",
    description:
      "The least height of the header, by which the server's page is laid out. 14 is 3.5rem.",
  },
  regionKey: {
    type: "string | null",
    default: "null",
    description:
      'A key that takes the focus round header, sidebars, main and footer, and back with Shift. "f6" is the usual one.',
  },
  skipLabel: {
    type: "string | null",
    default: '"Skip to content"',
    description: "The words of the link to the main part. null leaves it out.",
  },
};

const headerProps: PropDocs<AppShellHeaderOwnProps> = {
  sticky: {
    type: "boolean",
    default: "true",
    description:
      "Whether it stays in view while the page scrolls. It lets go when it would take more than a third of a low window.",
  },
  hideOnScroll: {
    type: "boolean",
    default: "false",
    description: "Leaves while people scroll down, and comes back when they turn round.",
  },
};

const mainProps: PropDocs<AppShellMainOwnProps> = {
  padding: {
    type: "Responsive<Space>",
    default: "{ base: 4, md: 6 }",
    description: "The room around the page's content.",
  },
  width: {
    type: '"prose" | "sm" | "md" | "lg" | "xl" | "full"',
    description: "The most room the content takes, as in Container. Without it, all there is.",
  },
  id: {
    type: "string",
    default: '"main"',
    description: "Its id, to which the skip link leads.",
  },
  label: {
    type: "string",
    default: '"Page"',
    description: "What it is called as a stop of Tab, while it scrolls by itself.",
  },
  scrollEntry: {
    type: "string",
    description:
      "With scroll=\"main\": your router's key of the visit, if the place to go back to isn't found without it.",
  },
};

const footerProps: PropDocs<AppShellFooterOwnProps> = {
  sticky: {
    type: "boolean",
    default: "false",
    description: "Whether it stays at the bottom of the window, such as for a row of actions.",
  },
};

export default {
  kind: "component",
  id: "app-shell",
  title: "App Shell",
  description: "The frame of an app: header, sidebar, page, details and footer in their places.",
  category: "navigation",
  keywords: [
    "layout",
    "app layout",
    "page frame",
    "dashboard layout",
    "admin layout",
    "sticky header",
    "holy grail",
    "panes",
  ],
  imports: [
    "AppShell",
    "AppShellBody",
    "AppShellHeader",
    "AppShellMain",
    "NavList",
    "NavListItem",
    "NavListLink",
    "Sidebar",
    "SidebarContent",
    "SidebarTrigger",
  ],
  usage:
    'export function Layout({ children }: { children: React.ReactNode }) {\n  return (\n    <AppShell>\n      <AppShellHeader>\n        <SidebarTrigger />\n        Harbour Books\n      </AppShellHeader>\n      <AppShellBody>\n        <Sidebar label="Shop">\n          <SidebarContent>\n            <NavList label="Pages">\n              <NavListItem>\n                <NavListLink href="/orders">Orders</NavListLink>\n              </NavListItem>\n            </NavList>\n          </SidebarContent>\n        </Sidebar>\n        <AppShellMain>{children}</AppShellMain>\n      </AppShellBody>\n    </AppShell>\n  );\n}',
  examples: [
    "app-shell-basic",
    "app-shell-header-over",
    "app-shell-details",
    "app-shell-panes",
    "app-shell-without-sidebar",
    "app-shell-sticky-footer",
  ],
  picture: { window: 800 },
  exampleTitles: {
    "app-shell-header-over": "The header over everything",
    "app-shell-details": "Details at the end",
    "app-shell-panes": "Panes, and a key that goes round them",
    "app-shell-without-sidebar": "Header and footer only",
    "app-shell-sticky-footer": "A bar of actions that stays",
  },
  notes: [
    {
      id: "parts",
      title: "How the parts stand",
      text: 'Any part can be left out. A Sidebar at the start goes before `AppShellMain` and one with `side="end"` after it, all of them right inside `AppShellBody`. The shell holds the state of the sidebars, so it takes `defaultOpen`, `saveAs` and the other props of SidebarProvider, and needs none around it. Put it in the layout around all pages. In a box of its own, such as a preview, give it `h-96 min-h-0`.',
    },
    {
      id: "scroll",
      title: "Which scrolling to choose",
      text: 'Keep `scroll="page"` for anything people read: the address bar of a phone folds away, and the browser goes back to the right place by itself. `scroll="main"` is for tools with panes. There the main part takes the focus at first, so that Space and Page Down work at once, and Back returns to the place one left, also after a reload. If your router changes the address before it shows the page, hand its key of the visit to `scrollEntry`.',
    },
    {
      id: "sticky",
      title: "What sticks below the header",
      text: "The height of the header is written nowhere else. When a banner or large text makes it taller, `--glowyx-app-shell-header` says so, and the sidebars follow. For your own sticky things in the page there is `--glowyx-sticky-top`: it is 0 when the header leaves, isn't sticky or stands outside of what scrolls. What gets the focus, or is jumped to by a link, stays clear of the header by itself.",
      code: '<h2 className="sticky top-(--glowyx-sticky-top) bg-background">May</h2>',
    },
  ],
  props: [
    {
      component: "AppShell",
      rows: shellProps,
      inherits: {
        ...partsNote,
        text: `All props of SidebarProvider as well, such as \`defaultOpen\` and \`saveAs\`. ${partsNote.text}`,
      },
    },
    { component: "AppShellHeader", rows: headerProps },
    { component: "AppShellMain", rows: mainProps },
    { component: "AppShellFooter", rows: footerProps },
  ],
  size: {
    limit: 3_700,
    why: "Five parts and their classes for two layouts and two ways to scroll, with the measuring, the clearing and the key that goes round.",
  },
  variants: {
    axes: {
      layout: ["sidebar-first", "header-first"],
      sidebar: ["flush", "floating", "inset"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "First comes the link that skips to the main part." },
    {
      keys: "F6, or your regionKey",
      action:
        "Goes to the next of header, sidebars, main and footer, with Shift to the one before. Off unless you set it.",
    },
    {
      keys: "Space, Page Down, arrow keys",
      action: "Scroll the main part, whichever way it scrolls.",
    },
  ],
  accessibility:
    "Header, sidebars, main and footer are landmarks, in the order of the document, and the skip link is the first stop of Tab. Focus never ends up under the sticky header or footer. A sticky header that would take more than a third of a low window, as at 400% zoom, scrolls away with the page instead. A main part that scrolls by itself is a stop of Tab with a name. Print shows the main part alone.",
  motion:
    "A header with `hideOnScroll` takes 200 ms to leave and to come back, and none with reduced motion. It stays while the focus of a keyboard is in it. Nothing moves when the page loads.",
} as const satisfies Item;
