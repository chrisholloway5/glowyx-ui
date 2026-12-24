import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-favicon",
  title: "useFavicon",
  description: "Puts a dot, a number or progress on the icon in the browser's tab.",
  category: "hooks",
  keywords: ["favicon", "tab icon", "notification dot", "badge", "progress", "unread count"],
  imports: ["useDocumentTitle", "useFavicon"],
  usage: `export function UnreadMark({ unread }: { unread: number }) {
  useFavicon({ badge: unread });
  useDocumentTitle((title) => (unread > 0 ? \`(\${unread}) \${title}\` : title));
  return null;
}`,
  clientUsage: true,
  examples: ["use-favicon-basic", "use-favicon-progress", "use-favicon-staging"],
  exampleTitles: {
    "use-favicon-basic": "A dot for something new",
    "use-favicon-progress": "A ring while files are sent",
    "use-favicon-staging": "Another icon for a test system",
  },
  notes: [
    {
      id: "where-it-shows",
      title: "Not every browser shows it",
      text: "Phones have no icon in a tab, and Safari seldom takes a new one once the page has loaded. So the mark may never be the only sign. Put the number in the title as well, with `useDocumentTitle`.",
    },
    {
      id: "the-page-icon",
      title: "The page's own icon",
      text: "The mark is drawn on the largest icon that the page names, or on `/favicon.ico` if it names none. The page's links stay where they are and are only put aside, and they are back as they were when nothing is asked for any more. If a router brings another icon, the mark is drawn on that one.",
    },
    {
      id: "other-sites",
      title: "An icon from another site",
      text: "A browser lets a script read a picture from another site only with that site's permission (CORS). Without it, or when there is no icon at all, the mark is drawn on a square with the first letter of the title. The console says so in development.",
    },
    {
      id: "several",
      title: "Several on one page",
      text: "The last component that asks for something gets the icon. When it leaves, or asks for nothing any more, it is the turn of the one before. The icon is drawn at most four times a second, so `progress` may change as often as it likes.",
    },
  ],
  signature: "useFavicon(options: UseFaviconOptions): void",
  parameters: {
    "options.badge": {
      type: "boolean | number",
      description:
        "true draws a dot, a number from 1 to 99 that figure, a larger one a dot. 0 and false draw nothing.",
    },
    "options.progress": {
      type: "number",
      description:
        "How much is done, from 0 to 1, as a ring round the icon. Without it there is no ring.",
    },
    "options.href": {
      type: "string",
      description:
        "The address of another icon, in place of the page's. A badge or a ring is then drawn on that one.",
    },
    "options.color": {
      type: "string",
      description:
        "The colour of the mark, as CSS writes it. By default it is the theme's --destructive for the badge and --primary for the ring.",
    },
  },
  returns: {
    type: "void",
    description: "Nothing. The page's icon is back when the component leaves the page.",
  },
  accessibility:
    "It is only a picture for the eye. The count or the progress has to stand in the title or on the page as well.",
  size: {
    limit: 2400,
    why: "It draws the mark on a canvas, the letter for an icon that can't be read too, and it puts the page's icons aside and back.",
  },
} as const satisfies Item;
