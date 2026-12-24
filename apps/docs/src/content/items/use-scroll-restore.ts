import type { UseScrollRestoreOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseScrollRestoreOptions> = {
  id: {
    type: "string",
    default: '"main"',
    description:
      "Tells two areas of one page apart, or two contents of one area: with the open tab's name, each tab keeps its own place.",
  },
  entry: {
    type: "string",
    description:
      "Names the visit, not the address: a new one for each pressed link, the old one again on Back. By default the browser's own key of the history entry.",
  },
  ready: {
    type: "boolean",
    default: "true",
    description:
      "false while the content is still loading. The position is neither set nor stored until it is true.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false leaves the area alone.",
  },
};

export default {
  kind: "hook",
  id: "use-scroll-restore",
  title: "useScrollRestore",
  description: "Brings a scrolling area back to where it was when people return to a page.",
  category: "hooks",
  keywords: ["scroll position", "scroll restoration", "back button", "remember scroll", "history"],
  imports: ["useScrollRestore"],
  usageImports: [{ names: ["type ReactNode", "useRef"], from: "react" }],
  usage:
    'export function Main({ children }: { children: ReactNode }) {\n  const main = useRef<HTMLElement>(null);\n  useScrollRestore(main);\n\n  return (\n    <main ref={main} className="h-dvh overflow-y-auto">\n      {children}\n    </main>\n  );\n}',
  clientUsage: true,
  examples: ["use-scroll-restore-basic", "use-scroll-restore-late"],
  exampleTitles: {
    "use-scroll-restore-basic": "A list that keeps its place",
    "use-scroll-restore-late": "Content that loads",
  },
  notes: [
    {
      id: "window",
      title: "Not for the page itself",
      text: "When the window scrolls, the browser or your router restores it. This hook is for an element with `overflow-y: auto`, such as the main part of an app with a fixed sidebar, which browsers leave at the top.",
    },
    {
      id: "visits",
      title: "New links start at the top",
      text: "Each step in the history is a visit of its own. A pressed link makes a new one, which has no stored position, so the area starts at the top, also when the same element shows the next page. If the new address has a hash, the area is left where it is, for the browser or your router to find the place. A step that is replaced stays the same visit to the browser, so if you redirect with `replace`, pass your router's key as below.",
    },
    {
      id: "router",
      title: "With a router",
      text: "The browser's key comes from the Navigation API. Browsers without it restore nothing, unless you pass the key that your router gives to its location. It is also the better choice when an area stays on the page while the router loads the next one: the key then changes together with the content. React Router calls every first visit `default`, so leave that one out.",
      code: 'const { key } = useLocation();\nuseScrollRestore(main, { entry: key === "default" ? undefined : key });',
    },
    {
      id: "late",
      title: "Content that comes late",
      text: "While the content is too short for the position, the hook waits for it to grow, for up to 3 seconds, and stops as soon as the reader scrolls. If loading can take longer, say so with `ready`: the wait begins when it is true.",
    },
    {
      id: "storage",
      title: "What is stored",
      text: "The positions of the last 50 visits are in `sessionStorage`, under `glowyx-scroll`: for this tab only, and until it is closed. Without storage nothing is restored.",
    },
  ],
  signature:
    "useScrollRestore(ref: RefObject<HTMLElement | null>, options?: UseScrollRestoreOptions): void",
  parameters: {
    ref: { type: "RefObject<HTMLElement | null>", description: "The element that scrolls." },
    "options.id": options.id,
    "options.entry": options.entry,
    "options.ready": options.ready,
    "options.enabled": options.enabled,
  },
  returns: { type: "void", description: "Nothing: it moves the element by itself." },
  accessibility:
    "It moves the content only, never the focus. Move that yourself when the page changes, with `preventScroll` where a position comes back.",
  motion:
    "The position is set at once and never glides: before the browser paints what React renders, or, on a page that comes from a server, as soon as the script runs.",
} as const satisfies Item;
