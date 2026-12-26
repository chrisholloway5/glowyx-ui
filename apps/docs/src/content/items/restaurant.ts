import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "restaurant",
  title: "Restaurant",
  description: "A website for a restaurant, with a menu, tables to book and dishes to take home.",
  category: "templates",
  keywords: ["cafe", "bar", "menu", "table booking", "takeaway", "food delivery", "bistro"],
  trades: ["food"],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "Says whether the house is open now or when it opens next, by its own clock, and shows a few dishes, where they come from and the next evenings.",
      sections: [],
    },
    {
      path: "/menu",
      title: "The card",
      does: "Has every dish as text. The courses follow the scroll, a filter marks what somebody can't eat, and it prints on one sheet.",
      sections: [],
    },
    {
      path: "/order",
      title: "To take home",
      does: "Takes an order with sizes, extras, a tip and delivery, adds it up to the penny, and names the minute at which it is ready.",
      sections: [],
    },
    {
      path: "/book",
      title: "A table",
      does: "Asks how many, which day and what time. When a day is full it leads to the next free one, and the link of a booking moves it or gives it back.",
      sections: [],
    },
    {
      path: "/events",
      title: "Evenings",
      does: "Lists what comes again, with its next dates worked out from a rule, and puts each into a calendar.",
      sections: [],
    },
    {
      path: "/contact",
      title: "The way here",
      does: "Says how to come and when, and how to call or write.",
      sections: [],
    },
    {
      path: "/terms",
      title: "Tables and orders",
      does: "Says what holds for a booking and an order. A sample text, which says so until yours stands there.",
      sections: ["legal-page"],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what the house knows about its guests, what for and for how long. A sample too.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "For a wrong address",
      does: "Names the page that was probably meant, and those that most people look for.",
      sections: ["not-found-page"],
    },
  ],
  look: {
    pairing: "font-pairing-elegant",
    settings: {
      brand: "amber",
      gray: "clay",
      corners: "pill",
      depth: "flat",
      density: "cozy",
      motion: "calm",
    },
  },
  makeItYours: [
    {
      text: "The hours, the holidays, the tables, the card and what goes home stand in one file, `content/house.ts`. The pages, the free tables, the times of an order and what search engines are told follow from it.",
    },
    {
      text: "The name, the street, the phone number and every page stand in `content/site.ts`, and all other words of the pages in `content/words.ts`.",
    },
    {
      text: "The evenings stand in `content/evenings.ts`, each with a rule such as the last Thursday of a month, so the page always shows the next ones. Where your things come from is in `content/larder.ts`.",
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`. It begins with the night: take `defaultMode` out of `app/layout.tsx`, and the visitor's device decides. Two places don't follow a new colour by themselves: `colour` in `content/site.ts` and `app/icon.svg`.",
    },
    {
      text: "The three pictures lie in `public/pictures/`, each by night and by day and once more for phones. Put your own there under the same names, and say in `content/pictures.ts` what they show.",
    },
    {
      text: "Bookings and orders stay in the visitor's browser until a server of yours takes them, and the pages say so. The functions to fill in stand in `lib/server.ts`, and the rules that your server can use again in `lib/tables.ts` and `lib/orders.ts`.",
    },
    {
      text: "The terms and the privacy notice are samples for a house that doesn't exist. They are no legal advice. Put your own into `components/legal-page/legal-page-data.tsx` and `content/privacy.tsx`, and have a lawyer read them.",
    },
  ],
  size: {
    limit: 395_000,
    why: "The page for a table shows its days, its times and its form at once, with a calendar for the later days. What only a press brings to light, the checkout and a booking that was made, comes after the page.",
  },
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content. The lamp is a button that says whether it is lit. Pictures behind words are left out for screen readers, and allergens are written as words.",
} as const satisfies Item;
