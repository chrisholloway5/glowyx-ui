import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "pricing-table",
  category: "website-templates",
  family: "pricing-plans",
  title: "Pricing Table",
  description: "Every feature of every plan in one table whose heads stay in view.",
  keywords: ["pricing", "comparison", "plans", "feature table", "compare", "matrix"],
  makeItYours: [
    {
      text: "Plans and lines stand in `pricing-table-data.tsx`. A line's `values` go by the plan's `id`: `true` draws a check, `false` a dash, and a text stands as it is, such as `\"No limit\"`.",
    },
    {
      text: "Two to four plans fit. A phone shows two, and people choose which: at first the recommended one and the one below it. `recommended` tints a plan's column and puts the word above its name.",
    },
    {
      text: "`about` is a sentence more on a line. It opens from a small button on a wide page, and stands below the line on a phone.",
    },
    {
      text: "All other words stand in the same file, under `labels`: those around a price, those of the controls, and what a check and a dash say to a screen reader. `locale` is the language that the prices are written in.",
    },
    {
      text: "The heads stay below a Navbar by themselves. If something else of yours is fixed to the top, set `--glowyx-inset-top` to its height on the element around both.",
    },
    {
      text: "With Pricing Cards on the same page, put one `BillingPeriodProvider` around both. The two switches then change together, and a screen reader hears it once. Without it each section has a period of its own. Put the page's other sections inside as well: one inside and one outside leave twice the usual space between them.",
      code: "<BillingPeriodProvider>\n  <PricingCards />\n  <PricingTable />\n</BillingPeriodProvider>",
    },
  ],
  keyboard: [
    { keys: "Arrow Left or Arrow Right", action: "Changes between monthly and yearly." },
    { keys: "Space", action: "Shows only the lines that differ, on the switch." },
    { keys: "Escape", action: "Closes the sentence on a line." },
  ],
  accessibility:
    "It is a real table at every width: a caption, a head for each plan and each line, and groups with heads of their own. No cell is empty, as a check says Included and a dash Not included. On a phone the two lists choose the plans, and choosing the one that the other list shows changes their places; the focus goes with the plan.",
} as const satisfies Item;
