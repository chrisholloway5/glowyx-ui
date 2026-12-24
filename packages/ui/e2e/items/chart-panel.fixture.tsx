// One panel that goes through all it can be, and one in a narrow and a wide place.
import {
  Button,
  ChartPanel,
  ChartPanelActions,
  ChartPanelContent,
  ChartPanelHeader,
  type ChartPanelStatus,
  ChartPanelTitle,
  ChartTable,
  LineChart,
} from "glowyx-ui";
import { useState } from "react";

const figures = {
  data: Array.from({ length: 60 }, (_, i) => ({
    day: `Day ${i + 1}`,
    visits: 100 + ((i * 7) % 40),
  })),
  index: "day",
  series: [{ key: "visits", label: "Visits" }],
  label: "Visits by day",
  locale: "en-US",
} as const;

const all = ["ready", "loading", "refreshing", "empty", "error"] as const;

export function States() {
  const [status, setStatus] = useState<ChartPanelStatus>("ready");
  const [tall, setTall] = useState(false);
  return (
    <main style={{ width: 480 }}>
      {all.map((next) => (
        <button key={next} type="button" onClick={() => setStatus(next)}>
          {next}
        </button>
      ))}
      <button type="button" onClick={() => setTall(true)}>
        tall
      </button>
      <ChartPanel
        size="sm"
        status={status}
        onRetry={() => setStatus("ready")}
        table={<ChartTable {...figures} />}
      >
        <ChartPanelHeader>
          <ChartPanelTitle>Visits</ChartPanelTitle>
        </ChartPanelHeader>
        <ChartPanelContent skeleton="bar">
          <LineChart {...figures} size={tall ? "lg" : "sm"} />
        </ChartPanelContent>
      </ChartPanel>
      <p>After</p>
      <input aria-label="Elsewhere" />
    </main>
  );
}

function Actions({ width }: { width: number }) {
  return (
    <div style={{ width }}>
      <ChartPanel>
        <ChartPanelHeader>
          <ChartPanelTitle>Visits of all the shops in the region</ChartPanelTitle>
          <ChartPanelActions>
            <Button size="sm">Save the numbers</Button>
          </ChartPanelActions>
        </ChartPanelHeader>
      </ChartPanel>
    </div>
  );
}

export const Wide = () => <Actions width={600} />;
export const Narrow = () => <Actions width={280} />;
