import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-contact",
  category: "website-templates",
  family: "site-footers",
  title: "Footer with the Way and the Hours",
  description: "Hours, address, a small plan and a number to ring, for a business with a door.",
  trades: ["local-services", "food", "health"],
  keywords: [
    "footer",
    "contact footer",
    "opening hours",
    "address",
    "map",
    "local business",
    "phone number",
  ],
  makeItYours: [
    {
      text: "The facts are one record, `place` in `site-footer-contact-data.tsx`. Hand it to the page that says where you are too, and the two always agree. A lunch break is a day with two spans, and a holiday one of the `overrides`: it stands below the week in the seven days before.",
    },
    {
      text: "Our sample stands still on a Tuesday. Put `at = null` in the data file, and the row of today is marked by the clock of the place.",
      code: "export const at: string | null = null;",
    },
    {
      text: "The plan is drawn with the page, so it needs no consent. Draw the blocks between your own streets, and say with `door` where you are. `plan={null}` leaves three columns.",
    },
    {
      text: "Other doors of yours go into `others`, each as a record with its own page.",
      code: "<SiteFooterContact others={[harbourShop]} />",
    },
    {
      text: "Search engines read the same record. `placeSchema` of Place Facts writes it for them, and Structured Data puts it into the page.",
      code: "<StructuredData data={placeSchema(place)} />",
    },
  ],
  accessibility:
    "It is the page's footer, so put it after `main` and not in it. The hours are a table that marks today, with days alike in one row. The plan is a figure whose name says where the door is, and the same sentence stands below the address. On a phone the number and the way come first, as two large buttons that say the number and the street.",
} as const satisfies Item;
