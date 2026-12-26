import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-columns",
  category: "website-templates",
  family: "site-footers",
  title: "Site Footer with Columns",
  description: "Your pages in four named columns, with logo, a line of text and the legal row.",
  keywords: ["footer", "sitemap", "links", "legal", "social links", "navigation"],
  makeItYours: [
    {
      text: "Pages, places and the legal row stand in `site-footer-columns-data.tsx`. Two to six groups fit. From three columns on, none of them is left alone in a row.",
    },
    {
      text: "Mark a link to another site as `external`: it gets a small arrow and opens in a new tab, and a screen reader hears both. A `badge` stands after a link, such as the number of open jobs.",
    },
    {
      text: '`variant="muted"` gives it a quiet ground, and `glow` a light from below in dark mode.',
    },
  ],
  accessibility:
    "One landmark named Footer holds the groups, each with an h2, so people can go from group to group. All links are open on a phone, in two columns: nothing folds, as people scroll down here to find something. Icon links have names that say what they are and where.",
} as const satisfies Item;
