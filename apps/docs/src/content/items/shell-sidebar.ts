import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "shell-sidebar",
  category: "app-templates",
  family: "work-shells",
  title: "Sidebar Shell",
  description:
    "An app's frame with a sidebar: workspace, grouped pages, search, account and content.",
  keywords: [
    "app layout",
    "admin layout",
    "dashboard layout",
    "app frame",
    "navigation",
    "collapsible sidebar",
    "drawer",
  ],
  makeItYours: [
    {
      text: 'Put it into the layout round your pages, in a file with "use client", and give it the address of the open page. It brings the page\'s `main` along, so your pages have none of their own.',
      code: '"use client";\n\nimport { usePathname } from "next/navigation";\n\nexport function Frame({ folded, children }: { folded?: boolean; children: ReactNode }) {\n  return (\n    <ShellSidebar path={usePathname()} defaultOpen={!folded}>\n      {children}\n    </ShellSidebar>\n  );\n}',
    },
    {
      text: "Whether the sidebar is folded lies in a cookie named `shell`. Read it in the layout, on the server: then the page comes as somebody left it, and nothing jumps.",
      code: 'const cookies = (await headers()).get("cookie");\nconst last = readRemembered<SidebarMemory>(cookies, "shell");\n\n<Frame folded={last?.open.main === false}>{children}</Frame>',
    },
    {
      text: "All pages stand once, as `nav` in `shell-sidebar-data.tsx`. The sidebar, the bar at a phone's foot (`inBar`, three to five of them) and the search are made from that list.",
      code: '{ label: "Loans", href: "/loans", icon: <HandshakeIcon />, inBar: true }',
    },
    {
      text: "`right` on an entry says who may open it, and `rights` what the person may. A group without any entry left isn't drawn. The page itself still has to ask on the server.",
      code: "<ShellSidebar rights={session.rights} />",
    },
    {
      text: "`counts` has the numbers beside the entries. Leave one out, or give `null`, until you know it: no number is better than a 0 that isn't true.",
    },
    {
      text: "A page below an entry, such as one job, gives its name in `title`, and pages between the two in `trail`.",
      code: '<ShellSidebar path="/jobs/412" title="Clarinet, pads and corks">',
    },
    {
      text: "With one workspace alone its name stands there without a menu. With more, `onWorkspaceChange` gets the `id` that somebody chose. Return a promise, and the new name waits with a spinner.",
    },
    {
      text: "The bell brings its list with the first press, from `shell-sidebar-notices.tsx`, so no page waits for it. When it doesn't come, that is said, and the next press tries again.",
    },
    {
      text: "`ping` is the address that tells whether your server answers. After two seconds without an answer a notice stands above the page.",
      code: '<ShellSidebar ping="/api/health" />',
    },
    {
      text: "Until you put your own page into it, it shows `samplePage`. Delete that, and the end of `shell-sidebar.tsx` that draws it.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Stops first at a link that skips to the page's content." },
    {
      keys: "Ctrl B or Command B",
      action: "Folds the sidebar, or opens the drawer in a narrow window.",
    },
    { keys: "Ctrl K or Command K", action: "Opens the search over all pages." },
    { keys: "Escape", action: "Closes the drawer, the search or a menu." },
  ],
  accessibility:
    'The page has a header, one `main` and a navigation named "Main" with the current page marked, also on the pages below it. Folded to icons, each entry keeps its name, in a tooltip and for a screen reader. The button says what it does: fold the sidebar, open it, or open the menu. The drawer holds the focus and gives it back. After a link the focus goes to the heading of the new page. The bar at a phone\'s foot and the sidebar are never in sight together.',
  motion:
    "The sidebar folds and the drawer slides in 200 ms. With reduced motion both are there at once.",
} as const satisfies Item;
