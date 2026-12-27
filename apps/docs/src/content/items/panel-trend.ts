import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "panel-trend",
  category: "app-templates",
  family: "dashboard-charts",
  title: "Trend with a Breakdown",
  description: "One figure over time, with its total and change, split by whatever explains it.",
  keywords: [
    "main chart",
    "revenue chart",
    "breakdown",
    "group by",
    "stacked chart",
    "time series",
    "compare periods",
    "dashboard chart",
  ],
  makeItYours: [
    {
      text: "The figures stand in `panel-trend-data.tsx`: one sum for each day from `start` on, and for each split the same once more by its parts. Days are joined to weeks and months in the browser, so one answer of your server serves all three.",
      code: `const trend = {
  start: "2026-03-30",
  values: [5210, 5180, 5340],
  before: [5050, 5010, 5190],
  splits: [{ id: "region", name: "Region", parts: [{ id: "n", name: "North", values: [1310, 1290, 1330], before: 3820 }] }],
};`,
    },
    {
      text: 'It shows sums: litres, orders, income. A rate or an average can\'t be added up. If yours come by week or by month already, say so with `every: "week"`, and no other step is offered.',
    },
    {
      text: "While they load, pass `status`. After an error the panel says so in its own place, and with `onRetry` it has a button. The sample shows only where neither `trend` nor `status` is given.",
      code: "<PanelTrend trend={data ?? null} status={status} onRetry={refetch} />",
    },
    {
      text: '`good` colours the change: `"up"` for income, `"down"` for complaints. By default it has no colour.',
    },
    {
      text: "`defaultSplit` and `defaultStep` are what it begins with. More than six parts are the five largest and Other, as five colours is what a theme has for charts.",
    },
    {
      text: "Where the parts don't add up to the total, the difference stands as Not assigned. If you see it and don't expect it, something is missing in your query.",
    },
    {
      text: "Alone it has room around it. Inside a Dashboard it takes the Dashboard's.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes from the chart or table switch through the split, the step, amounts or shares, the chart, the names of the parts and what is in Other.",
    },
    {
      keys: "Arrow keys",
      action: "In the chart: the step before or after, read with its figures.",
    },
    { keys: "Home or End", action: "In the chart: the first or last step." },
    { keys: "Enter or Space", action: "On the name of a part: hides it, or shows it again." },
  ],
  accessibility:
    "A group named by its title, and no landmark: a page may have many panels. The chart is a figure with a sentence about where it starts, ends, is highest and lowest, and each step is read with its figures. The switch shows the same figures as a table with a column for each part. The names of the parts are buttons that say whether their part is shown. A week or month that the period cuts off has a star in the chart and in the table, and the foot says what it means. The sentence at the foot is worked out from the figures, and there is none when little has changed.",
  motion:
    "The parts glide to new heights when a step or a split is chosen, and are there at once with reduced motion.",
} as const satisfies Item;
