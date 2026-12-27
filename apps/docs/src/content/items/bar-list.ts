import type { BarListItem, BarListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  label,
  description,
  showLabel,
  format,
  locale,
  emptyLabel,
  loading,
  loadingLabel,
  animate,
} = chartBaseRows;

const barListProps = {
  data: {
    type: "BarListItem[]",
    description: "One row for each. The names tell the rows apart.",
  },
  scale: {
    type: '"largest" | "total" | number',
    default: '"largest"',
    description:
      "What a bar of full width means: the largest value, the sum of all, or a number of yours, such as a target.",
  },
  sort: {
    type: '"value" | "none"',
    default: '"value"',
    description: "The largest first, or as given. Equal ones stay as given.",
  },
  share: {
    type: "boolean",
    default: "false",
    description: "Writes the share of the sum beside each value. The shares add up to 100%.",
  },
  compare: {
    type: "boolean",
    default: "false",
    description: "Writes the change since each row's before beside its value.",
  },
  max: {
    type: "number",
    default: "10",
    description:
      "Above this many rows the others fold away under a button. The picked row always shows.",
  },
  value: {
    type: "string | null",
    description:
      "The picked row, by its name, when you hold it. With it, with defaultValue or with onValueChange, rows without a link are buttons.",
  },
  defaultValue: { type: "string | null", description: "The row that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the name that was picked, and with null when it is pressed again.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "The colour of the bars. They are a tint of it, on which the names stay readable.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 28, 36 or 44px, with text to match. A long name makes its row higher.",
  },
  label,
  description,
  showLabel,
  format,
  locale,
  moreLabel: {
    type: "string",
    default: '"Show all {count}"',
    description: "On the button that unfolds the rest.",
  },
  fewerLabel: {
    type: "string",
    default: '"Show fewer"',
    description: "On the same button afterwards.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Stands for a value that is null.",
  },
  newLabel: {
    type: "string",
    default: '"New"',
    description: "Stands for a change from zero, which has no percentage.",
  },
  changeText: {
    type: '(change: "up" | "down" | "same", percent: string) => string',
    description:
      "What a screen reader says for a change. By default up 12%, down 12% and no change.",
  },
  emptyLabel,
  loading,
  loadingLabel,
  animate: {
    ...animate,
    description:
      "Rows and bars glide to their new places; with enter the bars also grow in once, when they are first seen.",
  },
} satisfies PropDocs<BarListOwnProps>;

const itemRows = {
  name: { type: "string", description: "What the row is called." },
  value: {
    type: "number | null",
    description: "Its number. One of zero or below is written and has no bar.",
  },
  before: { type: "number | null", description: "An earlier value, for compare." },
  href: { type: "string", description: "Makes the row a link, all of it." },
  render: {
    type: "ReactElement",
    description: 'Your router\'s link in place of the <a>, such as <Link href="/pricing" />.',
  },
  icon: { type: "ReactNode", description: "A 16px picture before the name, such as a flag." },
  description: { type: "string", description: "A second, smaller line below the name." },
  color: { type: "string", default: "the list's", description: "Any CSS colour for its bar." },
} satisfies PropDocs<BarListItem>;

export default {
  kind: "chart",
  id: "bar-list",
  title: "Bar List",
  description: "A ranked list with a bar behind each name, for top pages, sources or countries.",
  category: "charts",
  keywords: ["ranking", "top list", "leaderboard", "horizontal bars", "top pages", "breakdown"],
  imports: ["BarList"],
  usage:
    'export function TopPages() {\n  return (\n    <BarList\n      data={[\n        { name: "Home", value: 4210 },\n        { name: "Pricing", value: 2380 },\n        { name: "Contact", value: 320 },\n      ]}\n      label="Top pages"\n    />\n  );\n}',
  examples: [
    "bar-list-basic",
    "bar-list-links",
    "bar-list-filter",
    "bar-list-compare",
    "bar-list-more",
  ],
  props: [
    { component: "BarList", rows: barListProps, inherits: renderNote("figure") },
    { component: "BarList data", rows: itemRows },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      rows: ["plain", "selectable"],
      share: ["without", "with"],
      compare: ["without", "with"],
    },
  },
  notes: [
    {
      id: "list-or-chart",
      title: "A list or a chart",
      text: 'A Bar List is read from top to bottom: the name lies on its bar and has the whole width, and there is no axis. For values below zero, several series or a target line take a Bar Chart, or a Stacked Bar Chart with `orientation="horizontal"`.',
    },
    {
      id: "long-lists",
      title: "Long lists",
      text: "Shares and bars are worked out from all rows you pass, also from those that are folded away. If you only pass the first ten of a thousand, the shares are those of the ten: work out your own and write them into `description`, or leave `share` out.",
    },
    layoutNote(
      "A Bar List is as high as its rows. Names are never cut: a long one wraps, and in large text on a phone the numbers go below it.",
      "In a right-to-left page the names stand on the right and the bars grow from there.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next row that is a link or a button, and to Show all." },
    { keys: "Enter", action: "Follows the link, or picks the row." },
    { keys: "Space", action: "Picks the row, or lets go of it." },
  ],
  accessibility:
    "It is a real ordered list in a figure named by label, and each row reads as Home, 4,210, 38%, up 12%. Rows are native links or buttons, and the picked one says that it is pressed. The bars are hidden from screen readers, because the numbers say the same. The names keep a contrast of 4.5:1 on them with the theme's colours in light and dark. Show all keeps the focus and says whether the list is open.",
  motion:
    "Rows glide to their new places in 200 ms when the order changes, and bars to their new lengths. With reduced motion both are there at once.",
  size: {
    limit: 3_500,
    why: "Ranking, shares, changes, links, a filter, folding and gliding are its own: it has no axis and takes only the figure from the shared parts.",
  },
  variables: [
    {
      name: "--glowyx-bar-list-height",
      default: "2.25rem",
      description: "The least height of a row.",
      part: "bar-list-row",
    },
    {
      name: "--glowyx-bar-list-gap",
      default: "0.25rem",
      description: "The space between two rows.",
      part: "bar-list-list",
    },
    {
      name: "--glowyx-bar-list-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a bar, and of its row under the keyboard.",
      part: ["bar-list-row", "bar-list-bar"],
    },
  ],
} as const satisfies Item;
