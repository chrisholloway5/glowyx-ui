// Radar charts in cards of several widths, for radar-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { RadarChart } from "../../src/components/charts/radar-chart.js";

const names = [
  "Speed",
  "Ease of learning",
  "Accessibility",
  "Documentation",
  "Verfügbarkeitsanforderungen",
  "Price",
];
const rows = names.map((name, i) => ({ name, now: 90 - i * 9, then: 40 + i * 8 }));

function App() {
  return (
    <main>
      {[280, 320, 480, 900].map((width) => (
        <div key={width} style={{ width, marginBottom: 40 }}>
          <RadarChart
            data={rows}
            index="name"
            series={[
              { key: "now", label: "This year" },
              { key: "then", label: "Last year" },
            ]}
            max={100}
            label={`Radar ${width}`}
            locale="en-US"
          />
        </div>
      ))}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
