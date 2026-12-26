// A chart with more columns than fit, for heatmap.spec.ts.
import { createRoot } from "react-dom/client";
import { Heatmap } from "../../src/components/charts/heatmap.js";

const hours = Array.from({ length: 24 }, (_, hour) => ({ key: `h${hour}`, label: `${hour}:00` }));
const rows = ["Monday", "Tuesday", "Wednesday"].map((day, row) => ({
  day,
  ...Object.fromEntries(hours.map(({ key }, hour) => [key, row * 24 + hour])),
})) as { day: string; [hour: string]: string | number }[];

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div style={{ maxWidth: 900, display: "grid", gap: 24 }}>
      <Heatmap data={rows} index="day" series={hours} label="Hours" locale="en-US" />
      <Heatmap
        data={rows}
        index="day"
        series={hours.slice(0, 3)}
        label="Three columns"
        locale="en-US"
      />
      <Heatmap
        data={rows}
        index="day"
        series={["Projects", "Members", "Billing", "Reports", "Settings"].map((label, i) => ({
          key: `h${i}`,
          label,
        }))}
        label="Names"
        locale="en-US"
      />
      <Heatmap
        data={[{ day: "Monday", a: -0.16, b: 0.18 }]}
        index="day"
        series={[
          { key: "a", label: "A" },
          { key: "b", label: "B" },
        ]}
        showValues="always"
        totals="rows"
        format={{ style: "percent", signDisplay: "exceptZero" }}
        label="Change"
        locale="en-US"
      />
      <Heatmap
        data={rows}
        index="day"
        series={[
          "Orders taken by telephone",
          "Orders that came by mail",
          "Orders in all of the shops",
          "Orders from the phone app",
        ].map((label, i) => ({ key: `h${i}`, label }))}
        format={{ minimumFractionDigits: 2 }}
        label="Long names"
        locale="en-US"
      />
    </div>,
  );
}
