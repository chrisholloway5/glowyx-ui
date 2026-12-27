import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "pricing-cards",
  category: "website-templates",
  family: "pricing-plans",
  title: "Pricing Cards",
  description: "Two to four plans side by side with a switch between monthly and yearly.",
  keywords: ["pricing", "plans", "price table", "subscription", "monthly yearly", "tiers"],
  makeItYours: [
    {
      text: "The plans stand in `pricing-cards-data.tsx`, up to four of them, the cheapest first. Write what is charged: `month` for each month, and `year` for the whole year at once. The price by the month, what a year saves and the line below the price are worked out from those two.",
    },
    {
      text: "Each button's address gets the period that shows, such as `/start?plan=house&period=year`. That is so in the server's HTML too, before the script runs.",
    },
    {
      text: "`recommended` marks one plan. `includes` names the plan that is in it as well, so that its list only says what comes on top.",
    },
    {
      text: "The words around a price and those of the switch stand in the same file, under `labels`. `locale` is the language that the prices are written in, so change it with the words.",
    },
    {
      text: 'In place of `prices` a plan can have `price: "free"` or `price: "custom"`, for one that you talk about first.',
    },
    {
      text: "With Pricing Table on the same page, put one `BillingPeriodProvider` around both. The two switches then change together, and a screen reader hears it once. Without it each section has a period of its own. Put the page's other sections inside as well: one inside and one outside leave twice the usual space between them.",
      code: "<BillingPeriodProvider>\n  <PricingCards />\n  <PricingTable />\n</BillingPeriodProvider>",
    },
  ],
  keyboard: [{ keys: "Arrow Left or Arrow Right", action: "Changes between monthly and yearly." }],
  accessibility:
    "The plans are a list, each under its own heading, and the recommended one says so in its name. The switch is a group of two choices; after a change a screen reader hears that the prices are others now. The buttons are named after their plans. What a plan holds is a real list, and its marks are drawn, not read. On a phone a long one shows five points and a button for the rest; pressing it moves the focus to the first of them.",
} as const satisfies Item;
