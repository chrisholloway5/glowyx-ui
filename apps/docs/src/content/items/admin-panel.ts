import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "admin-panel",
  title: "Admin Panel",
  description: "The inside of a shop or a product: lists to work through, records and figures.",
  category: "templates",
  keywords: [
    "admin dashboard",
    "back office",
    "internal tool",
    "order management",
    "crud app",
    "backend",
    "inventory",
  ],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Start",
      does: "Shows what waits for somebody, pile by pile, each with a way to begin. Below stand the figures of a time beside those before it, what runs low, and what was changed last.",
      sections: [],
    },
    {
      path: "/orders",
      title: "Orders",
      does: "Lists 5,000 orders to search, filter, sort, tick and save as views. All of that stands in the address, and a step for many at once can be taken back.",
      sections: [],
    },
    {
      path: "/orders/order",
      // Of the newest, one that waits to be packed on any day.
      query: "?id=58211",
      title: "An order",
      does: "Shows one order with its lines, its address and its history. One key does the step that is due and opens the next order of the list.",
      sections: [],
    },
    {
      path: "/customers",
      title: "Customers",
      does: "Keeps the list beside the customer that is open, with contact, figures, last orders and a note.",
      sections: [],
    },
    {
      path: "/products",
      title: "Products",
      does: "Lists the parts with price and stock. A new count is typed straight into the table.",
      sections: [],
    },
    {
      path: "/products/new",
      title: "A new product",
      does: "Asks for a part in sections, says at once whether its number is free, and keeps a half-filled form.",
      sections: [],
    },
    {
      path: "/reports",
      title: "Report",
      does: "Adds up sales, orders and pieces by month, week, customer or kind of part, as a chart and as a table to print.",
      sections: [],
    },
    {
      path: "/changes",
      title: "Changes",
      does: "Says who changed what and when, and takes back what was changed here.",
      sections: [],
    },
    {
      path: "/settings",
      title: "Settings",
      does: "Sets how orders are worked through and how the panel looks on this device.",
      sections: [],
    },
  ],
  libs: ["seeded-random"],
  look: {
    pairing: "font-pairing-enterprise",
    settings: {
      brand: "blue",
      gray: "slate",
      corners: "small",
      depth: "flat",
      density: "compact",
      motion: "quick",
    },
  },
  makeItYours: [
    {
      text: "Everything that the pages ask for and change goes through the functions in `lib/server.ts`, which answer from a sample. Put a request to your server in place of each and keep the names: no page has to change. Then `lib/sample/`, `lib/pretend.ts` and the two `components/sample-…` files can go.",
    },
    {
      text: "What an order can be, which step comes next and what it is called stands in `lib/orders.ts`, with the columns, the filters and the views of the list.",
    },
    {
      text: "Who may see and do what stands in `lib/rights.ts`. It only hides what would be refused: your server has to refuse it too.",
    },
    {
      text: "The name, the web address, the currency, who gives the rights and every page stand in `content/site.ts`, the shortcuts in `content/keys.ts`. The sign is in `components/brand.tsx`, that of the browser's tab in `app/icon.svg`.",
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`. `colour` in `content/site.ts` and `app/icon.svg` don't follow a new colour by themselves.",
    },
    {
      text: "The company, its people, customers, parts and numbers are invented. There is no sign-in: put yours in front of it before anybody else can reach the address.",
    },
  ],
  size: {
    limit: 440_000,
    styles: 90_000,
    why: "The form for a new product is the heaviest page: it has fields for sums and numbers, prices by quantity and a draft, in a frame with a menu, an account and what takes a step back. The lists load their filters and their export after the page. Its nine pages use some 120 pieces, from charts and a calendar to a search over everything, whose styles are one file.",
  },
  accessibility:
    "Every list works with the keyboard alone, and single letters can be switched off in the settings. Each page has one h1, which a new order takes the focus to.",
} as const satisfies Item;
