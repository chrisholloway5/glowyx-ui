import {
  AreaChart,
  BarChart,
  ChartExport,
  ChartFrame,
  ChartPlot,
  ChartZoom,
  chartToSvg,
  DonutChart,
  StackedBarChart,
  useChartFrame,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const months = [
  { month: "Jan", online: 1840.5, shop: 1261 },
  { month: "Feb", online: 1987, shop: 1194.25 },
  { month: "Mar", online: 2241.75, shop: 1330 },
];
const days = Array.from({ length: 60 }, (_, i) => ({ day: `Day ${i + 1}`, steps: 100 + i }));
const answers = [
  { question: "Easy to find", no: 20, maybe: 15, yes: 65 },
  { question: "Fair price", no: 45, maybe: 25, yes: 30 },
];

/** The colour at places of an exported picture, counted from where its drawing begins, 24 px from the edges. */
async function coloursIn(svg: string) {
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const pen = document.createElement("canvas").getContext("2d");
  pen?.drawImage(image, 0, 0);
  return (x: number, y: number) =>
    [...(pen?.getImageData(24 + x, 24 + y, 1, 1).data ?? [])].join(" ");
}

declare global {
  interface Window {
    chartToSvg: typeof chartToSvg;
    coloursIn: typeof coloursIn;
  }
}
window.chartToSvg = chartToSvg;
window.coloursIn = coloursIn;

function Columns() {
  const { visible, values, x, y } = useChartFrame();
  return visible.map((row) => (
    <span
      key={row}
      style={{
        position: "absolute",
        bottom: 0,
        width: 8,
        background: "rgb(1, 2, 3)",
        left: `calc(${x(row)}% - 4px)`,
        top: `${y(values[0]?.[row] ?? 0)}%`,
      }}
    />
  ));
}

function App() {
  return (
    <div style={{ display: "grid", gap: 24, width: 480 }}>
      <section aria-label="Bars">
        <ChartExport
          data={months}
          formats={["png", "svg", "csv", "copy-image", "copy-data"]}
          source="Source: the till & the shop"
        />
        <BarChart
          data={months}
          index="month"
          series={[
            { key: "online", label: "Online" },
            { key: "shop", label: "In the <shop>" },
          ]}
          label="Revenue by month"
          labels="outside"
          locale="en-US"
          animate="none"
        />
      </section>
      <section aria-label="Inside">
        <AreaChart
          data={months}
          index="month"
          series={[
            { key: "online", label: "Online" },
            { key: "shop", label: "Shop" },
          ]}
          label="Income"
          legend="toggle"
          locale="en-US"
          animate="none"
        >
          <ChartZoom />
          <ChartExport />
        </AreaChart>
      </section>
      <section aria-label="Wide">
        <ChartFrame
          data={days}
          index="day"
          series={[{ key: "steps", label: "Steps" }]}
          label="Steps"
          mode="band"
          rowWidth="1.5rem"
          locale="en-US"
        >
          <ChartPlot>
            <Columns />
          </ChartPlot>
        </ChartFrame>
      </section>
      <section aria-label="Survey">
        <StackedBarChart
          data={answers}
          index="question"
          series={[
            { key: "no", label: "No" },
            { key: "maybe", label: "Maybe" },
            { key: "yes", label: "Yes" },
          ]}
          label="What visitors think"
          layout="diverging"
          orientation="horizontal"
          locale="en-US"
          animate="none"
        />
      </section>
      <section aria-label="Gone">
        <div style={{ width: 0, overflow: "hidden" }}>
          <DonutChart
            data={months}
            index="month"
            series={{ key: "online", label: "Online" }}
            label="Nobody sees this"
          />
        </div>
        <ChartExport labels={{ trigger: "Export nothing" }} />
      </section>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
