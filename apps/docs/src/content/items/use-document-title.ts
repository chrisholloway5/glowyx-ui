import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-document-title",
  title: "useDocumentTitle",
  description: "Sets the tab's title, for a number that changes or a call that comes in.",
  category: "hooks",
  keywords: ["document.title", "page title", "tab title", "unread count", "browser tab"],
  imports: ["useDocumentTitle"],
  usage: `export function UnreadTitle({ unread }: { unread: number }) {
  useDocumentTitle((title) => (unread > 0 ? \`(\${unread}) \${title}\` : title));
  return null;
}`,
  clientUsage: true,
  examples: ["use-document-title-basic", "use-document-title-timer"],
  exampleTitles: {
    "use-document-title-basic": "Unread messages",
    "use-document-title-timer": "The time left",
  },
  notes: [
    {
      id: "page-names",
      title: "Not for a page's name",
      text: "Search engines and previews of links read the title that the server sends. Set that with your framework: `metadata` in Next.js, or a `<title>` element in React 19. This hook is for what changes while the page is open. On a server it does nothing.",
    },
    {
      id: "several",
      title: "Several on one page",
      text: "The last component with a string gives the title. All functions are laid over it, in the order in which they mounted. When one leaves, the rest is worked out anew, so they may end in any order. If a router writes the title of the next page meanwhile, that one is the new ground, and the count stays in front of it.",
      code: 'useDocumentTitle("Call from Ada");\nuseDocumentTitle((title) => "(3) " + title);\n// "(3) Call from Ada"',
    },
    {
      id: "short",
      title: "The number first",
      text: "A tab in a crowded window shows about 20 letters, and often none. Put what changes at the front, and add `useFavicon` for a mark that is seen without any letters. An empty string is allowed, but browsers then show the address.",
    },
  ],
  signature:
    "useDocumentTitle(title: string | null | ((title: string) => string), options?: UseDocumentTitleOptions): void",
  parameters: {
    title: {
      type: "string | null | ((title: string) => string)",
      description:
        "A string replaces the title, a function gets the present one and returns another, null leaves it alone.",
    },
    "options.restore": {
      type: "boolean",
      default: "true",
      description:
        "Puts things back when the component leaves the page. With false its title stays until somebody writes another. Use that with a string: a function would be laid over its own result the next time.",
    },
  },
  returns: { type: "void", description: "Nothing." },
  accessibility:
    "A screen reader reads the title when a page opens or its tab is chosen, not when it changes. Announce what matters on the page too, with `useAnnounce`. Don't let the title blink: it distracts, and some screen readers read it again each time.",
} as const satisfies Item;
