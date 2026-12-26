import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "software-site",
  title: "Software Product",
  description:
    "A website for a product that teams buy on the web, with prices and a page per feature.",
  category: "templates",
  keywords: [
    "saas",
    "startup",
    "landing page",
    "product website",
    "pricing page",
    "marketing site",
  ],
  trades: ["software"],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "Shows what the product does, on a screen that stands up as people scroll and in tabs that change what is seen.",
      sections: [
        "hero-screen-below",
        "logos-row",
        "features-tabs",
        "features-rows",
        "cta-centered",
        "site-footer-columns",
      ],
    },
    {
      path: "/pricing",
      title: "Prices",
      does: "Compares the plans. Monthly or yearly turns every price, and the table says what is in each.",
      sections: ["pricing-cards", "pricing-table"],
    },
    {
      path: "/features/board",
      title: "A feature",
      does: "Tells one thing the product does in full. Each comes from one list.",
      sections: ["cta-centered"],
    },
  ],
  look: {
    pairing: "font-pairing-launch",
    settings: { brand: "violet", gray: "gray", corners: "large", depth: "soft" },
  },
  makeItYours: [
    {
      text: "The name, the address and every page stand in `content/site.ts`. The menus, the links, the sitemap and the pictures of shared links follow from it.",
    },
  ],
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content.",
} as const satisfies Item;
