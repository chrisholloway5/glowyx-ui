import type {
  StatChangeOwnProps,
  StatGroupOwnProps,
  StatLabelOwnProps,
  StatOwnProps,
  StatValueOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const locale = {
  type: "Intl.LocalesArgument",
  default: "the visitor's",
  description:
    "The language the number is written in. The server and the first paint write en-US until the page is awake.",
} as const;

const statProps: PropDocs<StatOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the figure, 20, 30 or 36px, and of all that goes with it.",
  },
  surface: {
    type: '"plain" | "card" | "tinted"',
    default: '"plain"',
    description: "Without a box, a card, or a card tinted in the primary colour with a glow.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description: "Where the text stands.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Puts placeholders over all but the label. What was there keeps its size, so nothing jumps.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "Read to screen readers while it loads.",
  },
};

const labelProps: PropDocs<StatLabelOwnProps> = {
  help: {
    type: "string",
    description:
      "Explains the figure. Adds a question mark that opens it. Not for a Stat that is a link.",
  },
  helpLabel: {
    type: "string",
    default: '"About this figure"',
    description: "The name of the question mark.",
  },
};

const valueProps: PropDocs<StatValueOwnProps> = {
  value: {
    type: "number | null",
    description:
      "The figure. Without one it shows a dash. Anything else, such as a figure that counts up, goes in as children.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: 'How it is written, such as { style: "currency", currency: "EUR" }.',
  },
  unit: {
    type: "string",
    description: 'A unit that Intl knows, such as "kilometer", or one of your own, such as "kWh".',
  },
  locale,
  noValueLabel: {
    type: "string",
    default: '"No value"',
    description: "Read to screen readers in place of the dash.",
  },
};

const changeProps: PropDocs<StatChangeOwnProps> = {
  value: {
    type: "number | null",
    description:
      "A fraction: 0.12 is 12%. With format any number. null, NaN and Infinity say that there is no earlier value.",
  },
  good: {
    type: '"up" | "down" | "neither"',
    default: '"up"',
    description: 'Which way is good, and so green. With "neither" it has no colour.',
  },
  from: { type: "ReactNode", description: 'What it is compared with, such as "from last month".' },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How it is written when it isn't a percentage.",
  },
  locale,
  upLabel: {
    type: "string",
    default: '"Up"',
    description: "Read to screen readers before a rise, in place of the arrow and the plus.",
  },
  downLabel: { type: "string", default: '"Down"', description: "The same before a fall." },
  noChangeLabel: {
    type: "string",
    default: '"No change"',
    description: "Shown for a change of 0.",
  },
  noEarlierLabel: {
    type: "string",
    default: '"No earlier value"',
    description: "Shown when there is nothing to compare with.",
  },
};

const groupProps: PropDocs<StatGroupOwnProps> = {
  label: {
    type: "string",
    description: 'What the figures are about, such as "This month". Required.',
  },
  columns: {
    type: '"auto" | 1 | 2 | 3 | 4 | 5 | 6',
    default: '"auto"',
    description:
      "How many stand side by side at most. There are fewer where they would be too narrow. A last one alone is as wide as the others.",
  },
  lines: {
    type: "boolean",
    default: "false",
    description: "Joins plain tiles, with a line between them. Put the group in a Card then.",
  },
};

export default {
  kind: "component",
  id: "stat",
  title: "Stat",
  description: "One figure with its name, its change and room for a small chart.",
  category: "data-display",
  keywords: [
    "stat card",
    "kpi",
    "metric",
    "number",
    "statistic",
    "figure",
    "trend",
    "dashboard tile",
  ],
  imports: ["Stat", "StatChange", "StatLabel", "StatValue"],
  usage:
    'export function Orders() {\n  return (\n    <Stat surface="card">\n      <StatLabel>Orders</StatLabel>\n      <StatValue value={1284} />\n      <StatChange value={0.12} from="from last month" />\n    </Stat>\n  );\n}',
  examples: ["stat-basic", "stat-group", "stat-with-sparkline", "stat-linked", "stat-loading"],
  exampleTitles: {
    "stat-group": "Four figures in one card",
    "stat-with-sparkline": "With a small chart",
    "stat-linked": "Tiles that open a report",
    "stat-loading": "While it loads",
  },
  notes: [
    {
      id: "good",
      title: "Up isn't always good",
      text: 'The colour of a change comes from `good`, not from its sign. Fewer errors, returns or complaints are good news: set `good="down"`, and the fall is green with its arrow down.',
      code: '<StatChange value={-0.15} good="down" from="from October" />',
    },
    {
      id: "change",
      title: "Working out the change",
      text: "Pass the plain division. An earlier value of 0 gives Infinity or NaN, and the tile then says that there is no earlier value.",
      code: "<StatChange value={(now - before) / Math.abs(before)} />",
    },
    {
      id: "long-figures",
      title: "Figures that are too long",
      text: "A figure given as `value` gets smaller where its tile is narrow, and then short, as in 1.2M. The whole number is in its title, and a screen reader reads it in full. Children of `StatValue` are drawn as they are, and wrap.",
    },
    {
      id: "links",
      title: "A tile that is a link",
      text: "Pass your link as `render` to `Stat`: the whole tile can then be pressed. Leave `help` out of it, since a link can't hold a button.",
    },
  ],
  props: [
    { component: "Stat", rows: statProps, inherits: renderNote("div") },
    { component: "StatLabel", rows: labelProps, inherits: renderNote("div") },
    { component: "StatValue", rows: valueProps, inherits: renderNote("div") },
    { component: "StatChange", rows: changeProps, inherits: renderNote("div") },
    { component: "StatGroup", rows: groupProps, inherits: partsNote },
  ],
  // The scene has no question mark. And Stat finds its label by its type, which a control would hide.
  panel: { controls: { StatLabel: { helpLabel: false } } },
  variants: {
    axes: {
      surface: ["plain", "card", "tinted"],
      size: ["sm", "md", "lg"],
      change: ["up-good", "up-bad", "down-good", "down-bad", "none"],
      chart: ["none", "sparkline", "progress"],
      state: ["ready", "loading"],
    },
    except: [
      {
        when: { state: ["loading"], change: ["up-bad", "down-good", "down-bad", "none"] },
        why: "While it loads the change can't be seen.",
      },
      {
        when: { state: ["loading"], chart: ["sparkline", "progress"] },
        why: "A placeholder looks the same whatever chart is under it.",
      },
      {
        when: { size: ["sm"], chart: ["sparkline", "progress"] },
        why: "The small size has no room for a chart.",
      },
    ],
  },
  accessibility:
    'A Stat is a group named by its StatLabel, which has to stand straight in it. The direction of a change is said in words, "Up 12% from last month", and seen in an arrow and a sign, so it never rests on colour. Say in a StatDetail whether a change is good news where that isn\'t plain. A StatGroup is a list with a name. While a Stat loads it is busy, and a screen reader hears "Loading" and not the old figures.',
  motion:
    "Only the placeholders pulse, and they stand still with reduced motion. The figure doesn't count up by itself.",
  variables: [
    {
      name: "--glowyx-stat-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner.",
    },
    {
      name: "--glowyx-stat-pad",
      default: "1.25rem",
      description: "The space inside it.",
    },
    {
      name: "--glowyx-stat-value-text",
      default: "1.875rem",
      description: "How large the number is written.",
      part: "stat-value",
    },
    {
      name: "--glowyx-stat-gap",
      default: "1rem",
      description: "The space between the numbers of a group without lines.",
      part: "stat-group",
    },
  ],
} as const satisfies Item;
