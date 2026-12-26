// Two charts for marimekko-chart.spec.ts: one that turns, and one with a height of its own.
import { createRoot } from "react-dom/client";
import { MarimekkoChart } from "../../src/components/charts/marimekko-chart.js";

const data = [
  { device: "Phones", a: 10, b: 10, c: 20 },
  { device: "Laptops", a: 30, b: 10, c: 0 },
  { device: "Watches with a long name", a: 5, b: 1, c: 1 },
];
const series = [
  { key: "a", label: "Alder" },
  { key: "b", label: "Birch" },
  { key: "c", label: "Cedar" },
] as const;

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    <MarimekkoChart data={data} index="device" series={series} label="Market" locale="en-US" />
    <MarimekkoChart
      data={data}
      index="device"
      series={series}
      label="Low"
      locale="en-US"
      style={{ height: 192 }}
    />
  </main>,
);
