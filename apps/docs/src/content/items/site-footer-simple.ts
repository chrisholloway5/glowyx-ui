import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-simple",
  category: "website-templates",
  family: "site-footers",
  title: "Simple Footer",
  description: "One line: whose site it is, the few links the law wants, and where else to look.",
  keywords: [
    "footer",
    "small footer",
    "copyright",
    "legal links",
    "minimal footer",
    "app footer",
    "social links",
  ],
  makeItYours: [
    {
      text: "Links, icons and the line of rights stand in `site-footer-simple-data.tsx`. Two to seven links fit. For a site with more pages take Site Footer with Columns.",
    },
    {
      text: '`look="centered"` puts all on one axis, for a page that stands in the middle, such as a sign-in.',
      code: '<SiteFooterSimple look="centered" />',
    },
    {
      text: "Whatever you leave out leaves no gap: `places={[]}`, `links={[]}`, `brand={null}`.",
      code: "<SiteFooterSimple places={[]} />",
    },
    {
      text: 'It takes every prop of Site Footer: `variant="muted"` gives it a quiet ground, and `path` marks the page people are on.',
    },
  ],
  accessibility:
    "It is the page's footer, so put it after `main` and not in it. The links are a list in a navigation named Footer. Logo, links, icons and rights stand in this order for the eye, for Tab and for a screen reader; between a phone and a wide page the rights stand before the icons. Each icon has a name that says where it leads. It needs no script.",
} as const satisfies Item;
