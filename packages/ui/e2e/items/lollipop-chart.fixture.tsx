import { createRoot } from "react-dom/client";
import { LollipopChart } from "../../src/components/charts/lollipop-chart.js";

const rows = [
  { place: "A place with quite a long name", value: 12_345 },
  { place: "Another", value: 98_765 },
  { place: "Below", value: -23_456 },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ width: 288 }}>
    <LollipopChart
      data={rows}
      index="place"
      valueKey="value"
      label="Beside"
      locale="en-US"
      animate="none"
    />
    <LollipopChart
      data={rows}
      index="place"
      valueKey="value"
      label="Inside"
      dot="value"
      locale="en-US"
      animate="none"
    />
    <LollipopChart
      data={rows}
      index="place"
      valueKey="value"
      label="Upright"
      orientation="vertical"
      locale="en-US"
      animate="none"
    />
  </div>,
);
