import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "panel-alert-rule",
  title: "Panel Alert Rule",
  description: "A limit on a figure and who hears about it, with how often it would have rung.",
  category: "app-templates",
  family: "dashboard-figures",
  keywords: ["alert rule", "threshold", "notify me when", "monitoring", "alarm limit", "kpi alert"],
  makeItYours: [
    {
      text: "Pass `figure`, `people`, `ways` and `actions`. It watches nothing: your server does, by the saved rule. `save` and `remove` may answer `{ ok: false, message }`.",
      code: `const actions = {
  save: (rule) => post("/api/alerts/orders", rule),
  remove: () => post("/api/alerts/orders/remove"),
};`,
    },
    {
      text: "Count the same way on your server as `wouldRing` in `panel-alert-rule-math.ts` does, or change both. Quiet hours belong to whoever hears, so keep them there.",
    },
    {
      text: "Times without a figure are said and drawn as gaps. With `noNews` they ring too. A way back on the wrong side of the limit counts as the limit, and is saved so.",
    },
    {
      text: "Pass `usual` to draw what the figure usually is at a time, and `madeBy` to say whose rule it is; it says so when that name is not in `people`.",
    },
    {
      text: "A rule that somebody else changed arrives through `value`; keep it in your own state with `onValueChange`.",
    },
  ],
  accessibility:
    "The sentence is a group of labelled fields, named by the whole sentence. The limit's line is a slider that arrow, Page, Home and End keys move. A finger takes it at its number and scrolls the page everywhere else. How often it would have rung is said once changes rest.",
  motion: "None.",
} as const satisfies Item;
