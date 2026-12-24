import { createRoot } from "react-dom/client";
import { DumbbellChart } from "../../src/components/charts/dumbbell-chart.js";

const rows = [
  { place: "Wide", from: 1200, to: 9800 },
  { place: "Close", from: 5000, to: 5150 },
  { place: "Same", from: 4000, to: 4000 },
  { place: "Fall", from: 9000, to: 2500 },
];
const series = [
  { key: "from", label: "Before" },
  { key: "to", label: "After" },
] as const;
const shared = { data: rows, index: "place", series, locale: "en-US", animate: "none" } as const;

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <div style={{ width: 288 }}>
      <DumbbellChart {...shared} label="Values" labels="values" />
      <DumbbellChart {...shared} label="Narrow" labels="gap" direction />
    </div>
    <div style={{ width: 640 }}>
      <DumbbellChart {...shared} label="Wide" labels="gap" direction />
      <DumbbellChart
        {...shared}
        data={[{ place: "At the end", from: 9600, to: 9800 }]}
        series={[
          { key: "from", label: "Women" },
          { key: "to", label: "WWWWWW MMMMMM" },
        ]}
        label="Names"
      />
    </div>
  </>,
);
