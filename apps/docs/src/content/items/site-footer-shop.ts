import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-shop",
  title: "Shop Footer",
  description: "The end of a shop: delivery, returns, ways to pay and help, answered on the spot.",
  category: "website-templates",
  family: "site-footers-special",
  trades: ["retail"],
  keywords: [
    "ecommerce footer",
    "store footer",
    "delivery and returns",
    "payment methods",
    "customer service",
    "opening hours",
    "help",
  ],
  makeItYours: [
    {
      text: "All answers stand in `site-footer-shop-data.tsx`. Write the answer itself, such as a price or a number of days, and lead to the page with the conditions with `link`. `null` leaves an answer out, and the others share its room.",
      code: '<SiteFooterShop returns={{ days: 30, text: "Free of charge, in any of our shops." }} />',
    },
    {
      text: "Take the prices from where your checkout has them, so that they never say two things. `freeFrom` is the sum from which a way costs nothing.",
      code: 'delivery={{ ways: [{ label: "Standard", time: "2 to 4 days", price: "4.90", freeFrom: "50" }] }}',
    },
    {
      text: "`payment` names the ways to pay in words. The marks of payment companies belong to them, and each has its own rules for how a shop may show it. If you may, put yours there instead of the words.",
    },
    {
      text: "The hours are those of `timeZone`, wherever people are. Add a holiday as an override, and the footer says when you are back.",
      code: 'hours: { timeZone: "Europe/Vienna", week, overrides: [{ date: "2027-01-06", spans: [] }] }',
    },
    {
      text: "Three groups of links are enough here, as what people ask for most stands above them. For a shop with many more pages take Directory Footer.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the links of one answer after the other." },
    {
      keys: "Enter or Space on a group",
      action: "Opens or folds its links on a phone.",
    },
  ],
  accessibility:
    "It is the page's footer, so put it after `main`. Each question is a heading, so people can go from one to the next. The delivery ways and the ways to pay are lists, and the hours are a table with a name. Whether somebody is there now is written in words beside its dot, and isn't read out when it changes. On a phone the groups of links are buttons that say whether they are open, and without scripts all links show.",
  motion: "Only the arrow of a group turns on a phone. With reduced motion it does so at once.",
} as const satisfies Item;
