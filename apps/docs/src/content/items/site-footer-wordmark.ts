import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-wordmark",
  title: "Footer with Large Name",
  description: "The name as wide as the page at the very end, with a few links above it.",
  category: "website-templates",
  family: "site-footers-special",
  trades: ["agency"],
  keywords: [
    "footer",
    "big footer text",
    "wordmark footer",
    "giant logo footer",
    "studio footer",
    "brand footer",
  ],
  makeItYours: [
    {
      text: "Put your name into `wordmark`, in `site-footer-wordmark-data.tsx`. It fills the page's width in the font of your headings, whatever its letters are. The logo above it is `brand`.",
    },
    {
      text: "A name of more than about ten letters is small on a phone. `short` stands in its place there:",
      code: 'export const wordmark = { name: "Haddad Lettering", short: "Haddad" };',
    },
    {
      text: "`tone` puts it on a dark ground in both modes, `look` draws only the edges of the letters, and `reveals={false}` lets the name scroll with the page:",
      code: '<SiteFooterWordmark tone="inverse" look="outline" reveals={false} />',
    },
    {
      text: "A line without `href` is plain text, such as a street. Keep the lists short: for all pages of a large site take Site Footer with Columns.",
    },
  ],
  accessibility:
    "The large name is hidden from screen readers and can't be selected, since the logo above has the name and leads home. With forced colours it is an outline. On paper it is left out. The headings of the lists begin at `headingLevel`.",
  motion:
    "At the end of the page the letters stand still while the page lifts off them, by CSS alone. With reduced motion they scroll with the page.",
} as const satisfies Item;
