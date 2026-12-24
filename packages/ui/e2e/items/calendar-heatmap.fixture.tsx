// A year in a wide and in a narrow place, for calendar-heatmap.spec.ts.
import { createRoot } from "react-dom/client";
import { CalendarHeatmap } from "../../src/components/charts/calendar-heatmap.js";
import { addDays } from "../../src/lib/date-utils.js";

const year = Array.from({ length: 365 }, (_, day) => ({
  date: addDays("2026-01-01", day),
  value: day % 9,
}));

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div style={{ width: 340, display: "grid", gap: 24 }}>
      <CalendarHeatmap data={year} label="Weeks" locale="en-GB" />
      <CalendarHeatmap
        data={year.slice(0, 90)}
        view="months"
        valueLabel="{value} km"
        label="Months"
        locale="en-GB"
      />
      <CalendarHeatmap data={year.slice(0, 40)} label="Few weeks" locale="en-GB" />
    </div>,
  );
}
