import { DatePresets } from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** On 24 December, which the spec sets the clock to, these are the days of the year so far. */
const yearToDate = { start: "2026-01-01", end: "2026-12-24" };

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ margin: 16 }}>
      <h1>Report</h1>
      <DatePresets
        orientation="horizontal"
        label="Chips"
        timeZone="UTC"
        defaultValue={yearToDate}
      />
      <div style={{ width: 120 }}>
        <DatePresets
          label="Narrow"
          timeZone="UTC"
          presets={[
            { id: "a", label: "Since the shop opened its doors", date: (today) => today },
            { id: "b", label: "Donaudampfschifffahrtsgesellschaft", date: () => "2026-01-01" },
          ]}
        />
      </div>
      <div style={{ display: "flex", gap: 16 }}>
        <DatePresets label="Beside something higher" />
        <div style={{ width: 20, height: 900 }} />
      </div>
    </main>,
  );
}
