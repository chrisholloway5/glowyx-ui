import {
  AreaChart,
  ChartPanel,
  ChartPanelContent,
  ChartPanelHeader,
  ChartPanelTitle,
  ChartTable,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartPanel from "../content/items/chart-panel.ts";

const figures = {
  data: [
    { month: "Jan", visits: 420 },
    { month: "Feb", visits: 460 },
    { month: "Mar", visits: 390 },
    { month: "Apr", visits: 560 },
  ],
  index: "month",
  series: [{ key: "visits", label: "Visits" }],
  label: "Visits by month",
  indexLabel: "Month",
  locale: "en-US",
} as const;

export default function ChartPanelVariant({
  status,
  skeleton,
  view,
  size,
}: CombinationOf<typeof chartPanel>) {
  return (
    <ChartPanel
      status={status}
      onRetry={() => {}}
      table={<ChartTable {...figures} size="sm" />}
      defaultView={view}
      size={size}
      className="w-72 max-w-full"
    >
      <ChartPanelHeader>
        <ChartPanelTitle>Visits</ChartPanelTitle>
      </ChartPanelHeader>
      <ChartPanelContent skeleton={skeleton}>
        <AreaChart {...figures} size={size} />
      </ChartPanelContent>
    </ChartPanel>
  );
}
