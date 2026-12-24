// Charts whose marks chart-marks.spec.ts measures against their values and gridlines.
import { BarChart, LineChart } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const days = Array.from({ length: 9 }, (_, i) => ({
  day: `Day ${i + 1}`,
  // Day 1, day 3 and day 5 stand alone between gaps.
  net: [40, null, -20, null, 60, null, 30, 45, 20][i],
  spend: 10 + i,
}));

// Every bar reaches past a gridline or two.
const months = ["Jan", "Feb", "Mar"].map((month, i) => ({
  month,
  new: 330 + i * 10,
  returning: 280 + i * 10,
  refunds: 230 + i * 10,
}));

function App() {
  return (
    <main style={{ width: 640 }}>
      <div data-testid="line">
        <LineChart
          data={days}
          index="day"
          series={[
            { key: "net", label: "Net" },
            { key: "spend", label: "Spend" },
          ]}
          label="Net by day"
          locale="en-US"
        />
      </div>
      <div data-testid="bars">
        <BarChart
          data={months}
          index="month"
          series={[
            { key: "new", label: "New" },
            { key: "returning", label: "Returning" },
            { key: "refunds", label: "Refunds" },
          ]}
          label="Customers by month"
          locale="en-US"
        />
      </div>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
