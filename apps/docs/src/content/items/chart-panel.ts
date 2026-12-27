import type {
  ChartPanelContentOwnProps,
  ChartPanelOwnProps,
  ChartPanelTitleOwnProps,
  ChartSkeletonOwnProps,
  UseChartPanelReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const panelRows = {
  status: {
    type: '"ready" | "loading" | "refreshing" | "empty" | "error"',
    default: '"ready"',
    description:
      "What is known of the figures. loading has nothing to show yet; refreshing keeps the old chart while new figures are on their way.",
  },
  onRetry: {
    type: "() => unknown",
    description:
      "Loads the figures again after an error. The button works while status is loading or refreshing, and until a promise that this returns is settled. Without it there is no button.",
  },
  table: {
    type: "ReactNode",
    description:
      "The same numbers as a table, such as a Chart Table. With it the header has a switch between chart and table.",
  },
  view: { type: '"chart" | "table"', description: "Which of the two shows, when you hold it." },
  defaultView: {
    type: '"chart" | "table"',
    default: '"chart"',
    description: "Which of the two shows to begin with.",
  },
  onViewChange: {
    type: "(view) => void",
    description: "Called when the reader switches between chart and table.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The space inside, the title, and 10, 16 or 24rem for the content. Give the chart the same size.",
  },
  surface: {
    type: '"card" | "plain"',
    default: '"card"',
    description: "A card of its own, or nothing around it, for a panel that stands in a card.",
  },
  labels: {
    type: "Partial<ChartPanelLabels>",
    description:
      "The words, for another language: chart, table, view, retry, loading and updated are texts, announcement is a function of the title and the text. The last three are only said, and an empty text isn't.",
  },
} satisfies PropDocs<ChartPanelOwnProps>;

const titleRows = {
  headingLevel: {
    type: "2 | 3 | 4",
    default: "3",
    description: "The level of the heading, to fit the page's outline.",
  },
} satisfies PropDocs<ChartPanelTitleOwnProps>;

const contentRows = {
  skeleton: {
    type: '"line" | "bar" | "area" | "scatter" | "rows"',
    default: '"line"',
    description:
      "The shape that stands for the chart while it loads. In the table view it is rows.",
  },
  emptyLabel: {
    type: "string",
    default: '"No data"',
    description: 'What is written and said when status is "empty". Name the filter or the period.',
  },
  emptyAction: {
    type: "ReactNode",
    description: "A button below that, such as one that clears the filter.",
  },
  errorLabel: {
    type: "string",
    default: '"Could not be loaded"',
    description: 'What is written and said when status is "error".',
  },
} satisfies PropDocs<ChartPanelContentOwnProps>;

const skeletonRows = {
  shape: {
    type: '"line" | "bar" | "area" | "scatter" | "rows"',
    default: '"line"',
    description: "What the chart to come looks like.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "10, 16 or 24rem high, as a chart's own size.",
  },
} satisfies PropDocs<ChartSkeletonOwnProps>;

const answerRows = {
  status: { type: "ChartPanelStatus", description: "The panel's status." },
  view: { type: '"chart" | "table"', description: "Which of the two shows." },
  setView: { type: "(view) => void", description: "Shows the other one." },
  chart: {
    type: "ChartHandle | null",
    description:
      "The chart as it is drawn: element, label, rows, series, values and the rows in sight, with show(row) and hide() for its tooltip. null while there is none.",
  },
} satisfies PropDocs<UseChartPanelReturn>;

export default {
  kind: "chart",
  id: "chart-panel",
  title: "Chart Panel",
  description: "Title, figure, actions and loading, empty and error states around any chart.",
  category: "charts",
  keywords: [
    "chart card",
    "chart container",
    "chart skeleton",
    "loading chart",
    "empty chart",
    "dashboard card",
    "view as table",
  ],
  imports: [
    "AreaChart",
    "ChartPanel",
    "ChartPanelContent",
    "ChartPanelDescription",
    "ChartPanelHeader",
    "ChartPanelTitle",
  ],
  usage:
    'export function Visits() {\n  const months = [\n    { month: "January", visits: 420 },\n    { month: "February", visits: 460 },\n    { month: "March", visits: 510 },\n  ];\n\n  return (\n    <ChartPanel status="ready">\n      <ChartPanelHeader>\n        <ChartPanelTitle>Visits</ChartPanelTitle>\n        <ChartPanelDescription>First quarter</ChartPanelDescription>\n      </ChartPanelHeader>\n      <ChartPanelContent>\n        <AreaChart\n          data={months}\n          index="month"\n          series={[{ key: "visits", label: "Visits" }]}\n          label="Visits by month"\n        />\n      </ChartPanelContent>\n    </ChartPanel>\n  );\n}',
  examples: [
    "chart-panel-basic",
    "chart-panel-figure",
    "chart-panel-interval",
    "chart-panel-table",
    "chart-panel-empty",
    "chart-panel-error",
  ],
  exampleTitles: {
    "chart-panel-figure": "With a large figure",
    "chart-panel-interval": "By day, week or month",
    "chart-panel-table": "Chart and table",
    "chart-panel-empty": "Nothing for this filter",
    "chart-panel-error": "A failed request",
  },
  props: [
    { component: "ChartPanel", rows: panelRows, inherits: partsNote },
    { component: "ChartPanelTitle", rows: titleRows },
    { component: "ChartPanelContent", rows: contentRows, inherits: renderNote("div") },
    { component: "ChartSkeleton", rows: skeletonRows, inherits: renderNote("div") },
    { component: "useChartPanel", rows: answerRows },
  ],
  size: {
    limit: 3700,
    why: "Eight parts that share one state: five statuses at the same height, chart and table in one place, and what is said and where the focus goes when they change.",
  },
  variants: {
    axes: {
      status: ["ready", "loading", "refreshing", "empty", "error"],
      skeleton: ["line", "bar", "area", "scatter", "rows"],
      view: ["chart", "table"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: {
          status: ["ready", "refreshing", "empty", "error"],
          skeleton: ["bar", "area", "scatter", "rows"],
        },
        why: "The skeleton only shows while the figures load.",
      },
      {
        when: { status: ["loading", "empty", "error"], view: ["table"] },
        why: "Without figures there is neither a chart nor a table.",
      },
    ],
  },
  notes: [
    {
      id: "the-parts",
      title: "The parts without props of their own",
      text: "`ChartPanelHeader` holds the title, a `ChartPanelDescription` and a `ChartPanelStat` below each other. `ChartPanelActions` goes straight into it, and stands at its end, or below where there is no room. `ChartPanelStat` is a Stat that takes its size and its placeholder from the panel: put a `StatValue` and a `StatChange` in it. `ChartPanelFooter` stands below the chart, for a source or a link.",
    },
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "Put one chart into `ChartPanelContent`. It takes its name from the panel's title by itself, so the two never disagree; its own `label` stays the caption of its table. Give it the panel's `size`: the panel keeps that much room before there is a chart to measure. After that every state is as high as the chart was, and nothing below it moves.",
    },
    {
      id: "loading-and-refreshing",
      title: "Loading or refreshing",
      text: 'Say `"refreshing"` when the old figures still help, as for a new period or a reload every minute: the chart stays, a little greyer, under a thin moving line. Say `"loading"` when they would be wrong, as for another customer. Then a skeleton comes, but only after 150 ms, so a quick answer doesn\'t flash; until then the old chart stays, also when its rows are gone already.',
      code: '<ChartPanel\n  status={\n    query.isError ? "error" :\n    query.isPending ? "loading" :\n    query.data.length === 0 ? "empty" :\n    query.isFetching ? "refreshing" : "ready"\n  }\n  onRetry={query.refetch}\n>\n  …\n</ChartPanel>',
    },
    {
      id: "failed-refresh",
      title: "When a refresh fails",
      text: 'An error takes the chart\'s place. If the old figures are still worth reading, keep `status="ready"` and say in the footer from when they are, with an Inline Message for example.',
    },
    {
      id: "chart-and-table",
      title: "Chart and table",
      text: "Hand a Chart Table to `table`. It scrolls in the place of the chart, however long it is. The chart is taken out meanwhile, but the panel remembers which series the reader has switched off and how far they have zoomed in. Inside a Chart Group the group remembers it, for all its charts. Charts with nothing but a hidden table for screen readers leave that out then, as this one is for everybody.",
    },
    {
      id: "own-actions",
      title: "Buttons of your own",
      text: "`useChartPanel()` in a component inside the panel answers its status, its view and the chart as it is drawn, with all its rows and values. That is enough for a button that copies or saves them.",
      code: 'function CopyNumbers() {\n  const chart = useChartPanel()?.chart;\n  const lines = () =>\n    chart?.rows.map((row, i) => [row, ...chart.values.map((line) => line[i] ?? "")].join("\\t"));\n  return (\n    <CopyButton\n      size="sm"\n      label="Copy the numbers"\n      disabled={!chart}\n      value={() => lines()?.join("\\n") ?? ""}\n    />\n  );\n}',
    },
    {
      id: "skeleton-alone",
      title: "A skeleton by itself",
      text: "`ChartSkeleton` also stands alone, for a page that is still loading its code. It is hidden from screen readers, so say beside it that something is on its way.",
      code: '<ChartSkeleton shape="bar" size="sm" />',
    },
    {
      id: "in-a-dashboard",
      title: "In a dashboard",
      text: 'In a Dashboard the place is a `<DashboardCard bare>`, and `useDashboard().status` and `.onRetry` are what the panel takes. Of twenty panels that refresh by themselves each would say "Updated": give them `labels={{ updated: "" }}`, and let the dashboard speak for all.',
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves through the switch, the actions, the chart or the table, and the footer.",
    },
    { keys: "Arrow keys", action: "On the switch, change between chart and table." },
    { keys: "Enter or Space", action: "On Try again, loads the figures again." },
  ],
  accessibility:
    "The panel is a group named by its title, and so is the chart in it. It is no landmark, or a page of twenty would have twenty. A change of status is said once and politely, with the title before it, and never the numbers. The content has aria-busy while figures are on their way. Try again keeps the focus while it works; what had the focus and goes hands it to the content. The skeleton is hidden from screen readers.",
  motion:
    "A slow band of light goes through the skeleton, and a thin line runs while figures are refreshed. With reduced motion both stand still.",
  variables: [
    {
      name: "--glowyx-chart-panel-gap",
      default: "1rem",
      description: "The space between the head, the chart and the foot.",
    },
    {
      name: "--glowyx-chart-panel-pad",
      default: "1.25rem",
      description: "The space inside the card.",
    },
  ],
} as const satisfies Item;
