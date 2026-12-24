// Charts whose tooltip, marks and swatches charts.spec.ts reaches with a finger, a mouse, a key and a printer.
import { BarChart, DonutChart, LineChart } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const days = Array.from({ length: 12 }, (_, i) => ({
  day: `Day ${i + 1}`,
  // Day 3 and day 5 stand alone between gaps.
  net: [40, null, -20, null, 60, null, 30, 45, 20, -10, 25, 50][i],
  spend: 10 + i,
  // Every other day, so no two values meet and no line is drawn.
  alone: i % 2 ? null : 5 + i,
}));

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => ({
  month,
  new: 80 + i * 6,
  returning: 60 + i * 5,
  refunds: i === 1 ? -100 : 110 + i,
  none: 0,
}));

const barSeries = [
  { key: "new", label: "New" },
  { key: "returning", label: "Returning" },
  { key: "refunds", label: "Refunds" },
] as const;

/** Names and amounts that fill a tooltip. */
const sales = months.map(({ month }, i) => ({
  month,
  new: 1_930_000 - i * 45_000,
  returning: 1_680_000 - i * 35_000,
  refunds: 315_000 + i * 5_000,
}));
const salesProps = {
  index: "month",
  series: [
    { key: "new", label: "New customers" },
    { key: "returning", label: "Returning" },
    { key: "refunds", label: "Refunds" },
  ],
  format: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
  locale: "en-US",
} as const;

/** The last forty minutes. A press moves them on by one, as a page that keeps itself up to date does. */
function LastMinutes() {
  const [from, setFrom] = useState(0);
  const rows = Array.from({ length: 40 }, (_, i) => ({
    minute: `12:${String(10 + from + i).padStart(2, "0")}`,
    visits: 40 + ((from + i) % 7),
  }));
  const props = {
    data: rows,
    index: "minute",
    series: [{ key: "visits", label: "Visits" }],
    locale: "en-US",
  } as const;
  return (
    <div data-testid="minutes">
      <button type="button" onClick={() => setFrom(from + 1)}>
        Next minute
      </button>
      <LineChart {...props} label="Visits per minute, as a line" />
      <BarChart {...props} label="Visits per minute, as columns" />
    </div>
  );
}

function App() {
  return (
    <main>
      <div data-testid="lead" />
      <div data-testid="line">
        <LineChart
          data={days}
          index="day"
          series={[
            { key: "net", label: "Net", color: "#c01040" },
            { key: "spend", label: "Spend", color: "#1060c0" },
          ]}
          label="Net by day"
          locale="en-US"
        />
      </div>
      <button type="button">After</button>
      <div data-testid="bars">
        <BarChart
          data={months}
          index="month"
          series={barSeries}
          label="Customers by month"
          locale="en-US"
        />
      </div>
      <div data-testid="three-months">
        <BarChart
          data={months.slice(0, 3)}
          index="month"
          series={barSeries}
          label="Customers in three months"
          locale="en-US"
        />
      </div>
      <div data-testid="one-month">
        <BarChart
          data={months.slice(0, 1)}
          index="month"
          series={barSeries}
          label="Customers in January"
          locale="en-US"
        />
      </div>
      <div data-testid="three-months-sales">
        <BarChart {...salesProps} data={sales.slice(0, 3)} label="Sales in three months" />
      </div>
      <div data-testid="one-month-sales">
        <BarChart {...salesProps} data={sales.slice(0, 1)} label="Sales in January" />
      </div>
      <div data-testid="points">
        <LineChart
          data={days}
          index="day"
          series={[{ key: "alone", label: "Alone", color: "#a05010" }]}
          label="Every other day"
          locale="en-US"
        />
      </div>
      {/* Zeros draw no bar, so the only place this colour shows is the legend's swatch. */}
      <div data-testid="zeros">
        <BarChart
          data={months}
          index="month"
          series={[{ key: "none", label: "None", color: "#208020" }]}
          label="Nothing yet"
          legend
          locale="en-US"
        />
      </div>
      <div data-testid="empty">
        <LineChart
          data={[]}
          index="day"
          series={[]}
          label="Empty"
          emptyLabel="Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz"
        />
      </div>
      <div data-testid="tall">
        <LineChart
          data={days}
          index="day"
          series={[{ key: "spend", label: "Spend" }]}
          label="Spend by day"
          style={{ height: "20rem" }}
        />
        <BarChart
          data={months}
          index="month"
          series={[{ key: "new", label: "New" }]}
          label="New by month"
          style={{ height: "20rem" }}
        />
        <DonutChart
          data={months}
          index="month"
          series={{ key: "new", label: "New" }}
          label="New, by month"
          style={{ maxWidth: "20rem" }}
        />
      </div>
      <LastMinutes />
      <div data-testid="tail" />
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
