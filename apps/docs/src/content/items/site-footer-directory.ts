import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-directory",
  category: "website-templates",
  family: "site-footers-special",
  title: "Directory Footer",
  description:
    "A site map for a large site: many groups set like an index, and a field to find a page.",
  keywords: [
    "footer",
    "sitemap",
    "site map",
    "mega footer",
    "index",
    "footer search",
    "university",
    "council",
  ],
  makeItYours: [
    {
      text: "The groups stand in `site-footer-directory-data.tsx`. A group shows eight links and then `all`, the page about all of it. More links do no harm: the field finds them too. `most` changes the eight.",
    },
    {
      text: "Pass the address of your search as `searchAction`. Enter then sends the words there as `q`, also in a browser without scripts. Without it the field looks through these links alone, and people without scripts don't see it.",
      code: '<SiteFooterDirectory searchAction="/search" />',
    },
    {
      text: "On a phone the first two groups are open and the others are folded. Put those first that most people come for, or change the number with `openOnPhone`.",
    },
    {
      text: "For a site with fewer than about forty pages Site Footer with Columns is enough.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes down one column and then down the next, as the groups stand in the page.",
    },
    { keys: "Enter or Space on a group", action: "Opens or folds it on a phone." },
    { keys: "Escape in the field", action: "Clears it, and all groups are back." },
  ],
  accessibility:
    "It is the page's footer, so put it after `main`. All groups stand in one navigation named Footer, each under a heading of its own, so people can go from one to the next. On a phone each heading is a button that says whether its group is open. How many pages were found is read out after a pause in typing. While people type the footer keeps its height, so the field doesn't move away from them.",
  motion: "Only the arrow of a group turns on a phone. With reduced motion it does so at once.",
} as const satisfies Item;
