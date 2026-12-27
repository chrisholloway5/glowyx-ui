import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-usage",
  title: "Usage and Limits",
  description:
    "What a workspace has used of its plan, by whom, and what it will cost at this pace.",
  category: "app-templates",
  family: "settings-billing",
  keywords: [
    "usage",
    "quota",
    "metered billing",
    "spending limit",
    "usage alerts",
    "seats and storage",
    "forecast of costs",
  ],
  makeItYours: [
    {
      text: "Pass the running month from your server, its limits, and `actions`. Without `actions` the section says that it is a sample. `usage={null}` is for a workspace in which nothing has been counted yet.",
      code: '"use client";\n\n<SettingsUsage\n  usage={june}\n  firstMonth="2026-04"\n  limits={{ tellAt: 80, stopAt: null }}\n  actions={{ loadMonth, saveLimits }}\n/>',
    },
    {
      text: "Sums and forecasts come from your server: the section multiplies nothing, so it can't say another sum than the bill. Give `extra` as a decimal, and as `null` for a plan that ends at its limit instead of costing more.",
      code: 'metered: {\n  ...requests,\n  days: [571, 634, 602, 588, 547],\n  forecast: { used: 13700, extra: "7.40" },\n  extra: "0.00",\n  isStopped: false,\n}',
    },
    {
      text: "The stop has to hold on your server: refuse what is above it there, and say so with `isStopped`. The section asks before a new stop is set, and before one that is spent already, as it turns off what others build on. After that the page goes by the new stop, until you hand in `limits` and `usage` anew.",
    },
    {
      text: "What has no month, like seats or files, stands in `others` with `startsAgain: null`. A number without a limit has `included: null`.",
      code: 'others: [\n  { id: "seats", label: "People", unit: "seats", used: 9, included: 9, startsAgain: null },\n]',
    },
    {
      text: "For somebody who may look and not decide, pass `limits={null}` and `planHref={null}`.",
    },
  ],
  accessibility:
    "Each panel is a region named by its title. A meter reads its numbers and not a share, as 8,240 of 10,000 requests, and whether a limit is close is written beside it. The chart comes with a table of its days. Another month is announced with its total once it is here, and until then no old number stands under its name.",
  motion: "None of its own. The line of the chart grows once, and not with reduced motion.",
} as const satisfies Item;
