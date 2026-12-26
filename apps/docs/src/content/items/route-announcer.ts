import type { RouteAnnouncerProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const routeAnnouncerProps: PropDocs<RouteAnnouncerProps> = {
  path: {
    type: "string | null",
    description:
      'Required. The path of the page, such as "/orders/12". Another one is a new page. What follows a ? or a # doesn\'t count.',
  },
  focus: {
    type: '"heading" | "main" | "none" | (() => HTMLElement | null)',
    default: '"heading"',
    description:
      "Where the focus goes: to the first h1, to main, nowhere, or to the element that your function gives.",
  },
  announce: {
    type: "boolean",
    description:
      "Whether the title of the new page is read out. By default only where the focus stays where it is, as a heading that gets it is read out anyway.",
  },
  title: {
    type: "string | (() => string)",
    default: "the document's title",
    description:
      "The title of the page. When the document's title doesn't change within a second, the h1 is taken.",
  },
  message: {
    type: "(title: string) => string",
    default: "the title alone",
    description: "Makes the text that is read out from the title.",
  },
  scroll: {
    type: '"top" | "keep"',
    default: '"keep"',
    description:
      "top takes each new page to its start, for a router that doesn't. Back and Forward keep the place that the browser gives back.",
  },
};

export default {
  kind: "component",
  id: "route-announcer",
  title: "Route Announcer",
  description: "Tells screen readers that the page has changed, and moves the focus there.",
  category: "navigation",
  keywords: [
    "page change",
    "client-side routing",
    "focus management",
    "live region",
    "single page app",
    "accessibility",
  ],
  imports: ["RouteAnnouncer"],
  usage:
    'export function Shell({ pathname }: { pathname: string }) {\n  return (\n    <>\n      <RouteAnnouncer path={pathname} />\n      <main id="main">The page</main>\n    </>\n  );\n}',
  examples: ["route-announcer-basic", "route-announcer-message", "route-announcer-spoken-only"],
  exampleTitles: {
    "route-announcer-basic": "Three pages in one app",
    "route-announcer-message": "A text of your own",
    "route-announcer-spoken-only": "The focus stays where it is",
  },
  notes: [
    {
      id: "why",
      title: "Why an app needs it",
      text: "When a browser loads a page, screen readers read out its title and start at its top. In an app that changes its pages itself, none of this happens: the pressed link goes, the focus falls out of the page, and Tab begins at the header again. Route Announcer puts the focus on the heading of the new page, which is then read out.",
    },
    {
      id: "with-your-router",
      title: "With your router",
      text: "Render it once, beside what changes and never inside a page: it has to be there before the page is. The path comes from your router.",
      code: '// React Router\nimport { Outlet, useLocation } from "react-router";\n\nexport default function Root() {\n  return (\n    <>\n      <RouteAnnouncer path={useLocation().pathname} />\n      <Outlet />\n    </>\n  );\n}',
    },
    {
      id: "one-heading",
      title: "One h1 on each page",
      text: 'It looks for the first `h1`, in `main` when there is one. A page whose design has none can hide it with `className="sr-only"`. It waits a second for a page that is still loading, then the focus goes to `main`.',
    },
    {
      id: "nextjs",
      title: "In Next.js",
      text: "Next.js reads out the title of a new page by itself, so only the focus is missing. Render this in the root layout, beside the page.",
      code: '"use client";\n\nimport { RouteAnnouncer } from "glowyx-ui";\nimport { usePathname } from "next/navigation";\n\nexport function PageFocus() {\n  return <RouteAnnouncer path={usePathname()} announce={false} />;\n}',
    },
    {
      id: "what-is-a-page",
      title: "What counts as a page",
      text: "Every other `path` does. If the tabs of a page have addresses of their own, and the focus is to stay on the tab, pass only the part of the path that stands for the page.",
      code: '// "/boat/crew" and "/boat/log" are tabs of "/boat".\n<RouteAnnouncer path={pathname.split("/").slice(0, 2).join("/")} />',
    },
    {
      id: "left-alone",
      title: "When the focus stays where it is",
      text: "It leaves the focus in a field that has it, such as one with `autoFocus`, in an open dialog, and with people who have pressed Tab meanwhile. The title is read out instead. A link to a place on another page, such as `/help#refunds`, takes the focus to that place.",
    },
  ],
  props: [{ component: "RouteAnnouncer", rows: routeAnnouncerProps }],
  // Nothing of it can be seen, so all of them would look alike.
  variants: null,
  accessibility:
    "It serves WCAG 2.4.3, Focus Order, and 4.1.3, Status Messages. The heading has tabindex -1 for as long as it has the focus, and shows no ring, as Tab never stops there. The live region is polite and in the page from the start. Of two quick changes only the last is read out. A change after the ? or the # of the address does nothing: what a filter has changed is for the page to say.",
} as const satisfies Item;
