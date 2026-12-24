import { createRoot } from "react-dom/client";
import { BarRaceChart } from "../../src/components/charts/bar-race-chart.js";

const values = {
  Oslo: [9200, 9400],
  "Kirkjubaejarklaustur by the sea": [5100, 9900],
  WWW: [2400, 2300],
  Tromso: [700, 900],
};
const rows = Object.entries(values).flatMap(([name, list]) =>
  list.map((value, i) => ({ name, value, year: 2000 + i })),
);
const shared = {
  data: rows,
  index: "year",
  nameKey: "name",
  valueKey: "value",
  timeLabel: "Year",
  locale: "en-US",
} as const;

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <div style={{ width: 288 }}>
      <BarRaceChart {...shared} label="Narrow" />
      <BarRaceChart {...shared} label="Narrow beside" labels="beside" />
    </div>
    <div style={{ width: 640 }}>
      <BarRaceChart {...shared} label="Wide" />
      <div dir="rtl">
        <BarRaceChart {...shared} label="Mirrored" total />
      </div>
    </div>
  </>,
);
