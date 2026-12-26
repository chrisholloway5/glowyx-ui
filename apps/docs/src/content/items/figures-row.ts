import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "figures-row",
  category: "app-templates",
  family: "dashboard-figures",
  title: "Figures in a Row",
  description: "Three to six key figures side by side, each with its change and a small line.",
  keywords: [
    "kpi cards",
    "stat cards",
    "metrics",
    "key performance indicators",
    "dashboard header",
    "statistics",
    "trend",
  ],
  makeItYours: [
    {
      text: "The figures stand in `figures-row-data.tsx`. `value` and `before` are numbers and never texts: the change is worked out from them, and all of it is written as the page's language has it.",
      code: '{ id: "income", name: "Income", value: 18460, before: 16920, href: "/income" }',
    },
    {
      text: '`better: "less"` is for what should fall, such as a waiting time. With `rate` the figure is a share, such as 0.031, and changes in points: from 2% to 3% is one point, not 50%.',
    },
    {
      text: "`comparison` says once what all of them are compared with. Take the same number of days on both sides, or every month begins with a fall. Without an earlier time set it to `null` and leave `before` out. An earlier figure below zero gets no change: no percentage is right there.",
    },
    {
      text: '`look` puts each into a card, all of them into one ("joined"), or none ("plain"). `main` names the one that matters most: it comes first, in two columns.',
      code: '<FiguresRow look="joined" main="income" />',
    },
    {
      text: 'A figure whose `status` is "error" says so in its own place, and with `onRetry` it has a button. While its promise runs, that button works.',
      code: "<FiguresRow figures={figures} onRetry={(id) => reload(id)} />",
    },
    {
      text: "While they load, set `loading` and give the names. A `before` and a `trend` of any kind, `null` and `[]` too, keep their places, so nothing moves when the numbers come.",
    },
    {
      text: "With `href` the whole tile is a link. With `onOpen` it is a button that hands you the `id`, for a panel on the same page.",
    },
    {
      text: "Alone it has room around it. Inside a Dashboard it takes the Dashboard's.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes from tile to tile. Each is one stop." },
    { keys: "Enter", action: "Opens the tile's page or panel." },
  ],
  accessibility:
    'A list, in which each tile is a group named by its figure and read as name, figure and change: "Jobs reopened, 3.1%, down 0.4 points, better". Better and worse is said and not only coloured, and where less is better the word is there to see as well. The small lines are decoration, as the change says the same. When the figures have come that is said once, and not for each of them; one that failed is said by name.',
  motion:
    "None: the figures don't count up. The shapes that stand for them pulse while they load, and rest with reduced motion.",
} as const satisfies Item;
