import type {
  SidebarOwnProps,
  SidebarProviderOwnProps,
  SidebarRailOwnProps,
  SidebarTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const providerProps: PropDocs<SidebarProviderOwnProps> = {
  open: {
    type: "boolean | Record<string, boolean>",
    description:
      "Whether the sidebar is open, when you hold that yourself. With several, an object with one answer for each name.",
  },
  defaultOpen: {
    type: "boolean | Record<string, boolean>",
    default: "true",
    description: "Whether it is open at first, in the same form.",
  },
  onOpenChange: {
    type: "(open: boolean, name: string) => void",
    description:
      "Called with the name of the sidebar that somebody opens or folds. It isn't called for the drawer.",
  },
  defaultWidths: {
    type: "Record<string, number>",
    description:
      "The widths in px that people gave them earlier, by name, such as from the cookie.",
  },
  saveAs: {
    type: "string",
    description:
      "The name of a cookie that remembers which sidebars are open, and their widths. Without it nothing is stored.",
  },
  hotkey: {
    type: "string | null",
    default: '"mod+b"',
    description:
      'The keys that fold the sidebar called "main", or the first there is. null for none.',
  },
};

const sidebarProps: PropDocs<SidebarOwnProps> = {
  name: {
    type: "string",
    default: '"main"',
    description: "Tells several sidebars of one page apart.",
  },
  label: {
    type: "string",
    default: '"Sidebar"',
    description: "What screen readers call it. Give two sidebars two names.",
  },
  side: {
    type: '"start" | "end"',
    default: '"start"',
    description: "The side of the page it stands at. In right-to-left text, start is on the right.",
  },
  variant: {
    type: '"flush" | "floating" | "inset"',
    default: '"flush"',
    description:
      "flush goes from edge to edge with a line beside the page, floating is a rounded panel, and inset lets the page lie on it as a sheet.",
  },
  folds: {
    type: '"away" | "icons" | "never"',
    default: '"away"',
    description:
      "What is left when it is closed: nothing, or a strip of icons. never keeps it open.",
  },
  width: {
    type: "SidebarWidth",
    default: '"16rem"',
    description: 'Its width, and that of the drawer: "16rem", "256px" or 256.',
  },
  resizable: {
    type: "boolean",
    default: "false",
    description: "Whether people can drag its edge. It then needs a SidebarRail.",
  },
  minWidth: {
    type: "SidebarWidth",
    default: '"12rem"',
    description: "The least width by dragging. Below half of it, it folds.",
  },
  maxWidth: {
    type: "SidebarWidth",
    default: '"24rem"',
    description: "The greatest width by dragging.",
  },
  peek: {
    type: "boolean",
    default: "false",
    description: "Whether it opens over the page while the pointer rests at a closed one.",
  },
  drawerBelow: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "Below which width of the window it is a drawer: md is 48rem, lg 64rem.",
  },
  keepOpenOnLink: {
    type: "boolean",
    default: "false",
    description: "Leaves the drawer open when somebody follows a link in it.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The name of the button that closes the drawer.",
  },
};

const triggerProps: PropDocs<SidebarTriggerOwnProps> = {
  sidebar: {
    type: "string",
    default: '"main"',
    description:
      "The name of the sidebar it opens and folds. In a sidebar it is that one by itself.",
  },
  label: {
    type: "string",
    default: '"Toggle sidebar"',
    description: "What it does, for screen readers and its tooltip.",
  },
};

const railProps: PropDocs<SidebarRailOwnProps> = {
  label: {
    type: "string",
    default: '"Resize sidebar"',
    description: "What dragging it does, for screen readers, where the sidebar is resizable.",
  },
};

export default {
  kind: "component",
  id: "sidebar",
  title: "Sidebar",
  description:
    "The side of an app: opens, folds to icons, can be resized, and is a drawer on phones.",
  category: "navigation",
  keywords: [
    "side navigation",
    "app navigation",
    "drawer menu",
    "collapsible sidebar",
    "side panel",
    "hamburger menu",
    "off-canvas",
  ],
  imports: [
    "NavList",
    "NavListItem",
    "NavListLink",
    "Sidebar",
    "SidebarContent",
    "SidebarProvider",
    "SidebarTrigger",
  ],
  usage:
    'export function Layout({ children }: { children: React.ReactNode }) {\n  return (\n    <SidebarProvider>\n      <Sidebar label="Shop">\n        <SidebarContent>\n          <NavList label="Pages">\n            <NavListItem>\n              <NavListLink href="/orders">Orders</NavListLink>\n            </NavListItem>\n          </NavList>\n        </SidebarContent>\n      </Sidebar>\n      <main className="min-w-0 flex-1">\n        <SidebarTrigger />\n        {children}\n      </main>\n    </SidebarProvider>\n  );\n}',
  examples: [
    "sidebar-basic",
    "sidebar-icons",
    "sidebar-inset",
    "sidebar-floating",
    "sidebar-two-sides",
    "sidebar-resizable",
    "sidebar-controlled",
  ],
  exampleTitles: {
    "sidebar-icons": "Folded to icons",
    "sidebar-inset": "The page as a sheet",
    "sidebar-floating": "Floating, with a peek at the edge",
    "sidebar-two-sides": "Navigation and details",
    "sidebar-resizable": "A width of one's own",
    "sidebar-controlled": "Opened from a button elsewhere",
  },
  notes: [
    {
      id: "parts",
      title: "How the parts stand",
      text: "`SidebarProvider` is a row as tall as the window: the sidebars and your `main` stand beside each other in it. Put it in the layout around all pages, or folding is forgotten at each one. The sidebar stays in view while the page scrolls, and scrolls by itself when it is longer than the window. In a box of its own height, such as a preview, give the provider `h-96 min-h-0`. App Shell brings the provider along, with a place for a header and a footer.",
    },
    {
      id: "phone",
      title: "On a phone",
      text: "Below `drawerBelow` the sidebar is a drawer that the trigger opens. The switch is made by CSS, so a phone never shows the column first, and it is the same panel: open branches, typed text and the place in the list stay when a tablet is turned. It closes when somebody follows a link in it or the page changes, and not for a branch or a menu. `setOpen` and `toggle` from `useSidebar` work on whatever there is, while `open` speaks of the column alone. So every phone starts with a closed drawer, whatever `defaultOpen` says.",
    },
    {
      id: "folded",
      title: "What to hide beside the icons",
      text: 'With `folds="icons"` a Nav List shows its icons by itself, with the names in tooltips. For your own parts, such as the name beside a logo, there is the class `group-data-folded/sidebar:hidden`, or `group-data-folded/sidebar:sr-only` for a button\'s only name. The strip is as wide as a row of the list. For something wider, set `--glowyx-sidebar-icons` on the Sidebar.',
      code: '<SidebarHeader>\n  <Logo />\n  <span className="group-data-folded/sidebar:hidden">Harbour Books</span>\n</SidebarHeader>',
    },
    {
      id: "remembered",
      title: "Remembered, and right in the server's HTML",
      text: "`saveAs` keeps the state in a cookie. Read it on the server and hand it on, and the page comes with the sidebar as it was left. On a static page the cookie is read after hydration, and the sidebar takes its place without a motion. Without `saveAs` no cookie is set.",
      code: 'import { headers } from "next/headers";\nimport { readRemembered, type SidebarMemory } from "glowyx-ui";\n\nexport default async function Layout({ children }: { children: React.ReactNode }) {\n  const cookies = (await headers()).get("cookie");\n  const saved = readRemembered<SidebarMemory>(cookies, "app-sidebar");\n  return (\n    <SidebarProvider\n      saveAs="app-sidebar"\n      defaultOpen={saved?.open}\n      defaultWidths={saved?.widths}\n    >\n      {children}\n    </SidebarProvider>\n  );\n}',
    },
    {
      id: "several",
      title: "Two sidebars",
      text: 'Give the second one a `name`, and the same name to its trigger. `defaultOpen={{ details: false }}` closes that one alone, and `useSidebar("details")` gives its state. On a phone one drawer is open at a time.',
    },
    {
      id: "header",
      title: "Under a header of your own",
      text: "The sidebar starts below whatever `--glowyx-sticky-top` says. With a sticky header above the provider, set it there: `[--glowyx-sticky-top:3.5rem]`. App Shell measures its header and does this for you.",
    },
  ],
  props: [
    { component: "SidebarProvider", rows: providerProps, inherits: partsNote },
    { component: "Sidebar", rows: sidebarProps },
    { component: "SidebarTrigger", rows: triggerProps },
    { component: "SidebarRail", rows: railProps },
  ],
  size: {
    limit: 7_200,
    why: "One panel that is a column, a strip of icons, a drawer with all that a dialog does, and a pane that is resized and remembered, with the classes for two widths of the window.",
  },
  variants: {
    axes: {
      variant: ["flush", "floating", "inset"],
      side: ["start", "end"],
      state: ["open", "icons"],
    },
  },
  keyboard: [
    {
      keys: "Ctrl + B, or Command + B",
      action:
        "Folds and opens the sidebar. In a text field and in an editor it does what it does there.",
    },
    { keys: "Escape", action: "Closes the drawer, or a sidebar that a pointer has brought up." },
    {
      keys: "Arrow keys",
      action:
        "On the edge of a resizable one: move it by 10px, with Shift by 50px. Home and End go to its limits.",
    },
    { keys: "Enter", action: "On that edge: folds and opens it." },
  ],
  accessibility:
    "The column is a complementary landmark with the name `label`, and the Nav List in it the navigation. Folded away it is neither, and nothing in it can be reached. As a drawer it is a modal dialog with the same name: it takes the focus, the page behind it can't be reached, and Escape, the button beside it, a press on the page or a swipe closes it. The focus then goes back to what opened it. The trigger keeps its name and says by `aria-expanded` whether the sidebar is open. The rail is a pointer's shortcut and no stop for Tab, unless the sidebar is `resizable`: then it is a separator with keys. `peek` is for a pointer alone, so keep a trigger on the page.",
  motion:
    "Folding takes 200 ms, and what is in the sidebar keeps its lines while it slides. With reduced motion, on the first paint and when a remembered state takes its place, there is none.",
} as const satisfies Item;
