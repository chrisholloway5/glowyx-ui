import { CandlestickChart } from "glowyx-ui";

const prices = [
  { day: "2026-02-02", open: 41.17, high: 41.45, low: 39.41, close: 39.71 },
  { day: "2026-02-03", open: 39.77, high: 39.91, low: 38.96, close: 39.27 },
  { day: "2026-02-04", open: 39.36, high: 39.77, low: 39.26, close: 39.57 },
  { day: "2026-02-05", open: 39.79, high: 40.19, low: 39.52, close: 39.59 },
  { day: "2026-02-06", open: 39.93, high: 41.48, low: 39.8, close: 41.12 },
  { day: "2026-02-09", open: 40.78, high: 41.09, low: 40.58, close: 40.66 },
  { day: "2026-02-10", open: 40.44, high: 40.85, low: 40.17, close: 40.57 },
  { day: "2026-02-11", open: 40.81, high: 41.43, low: 40.44, close: 41.12 },
  { day: "2026-02-12", open: 41.12, high: 41.31, low: 40.26, close: 40.81 },
  { day: "2026-02-13", open: 41.16, high: 41.63, low: 40.17, close: 40.57 },
  { day: "2026-02-16", open: 40.44, high: 40.73, low: 40.01, close: 40.64 },
  { day: "2026-02-17", open: 40.57, high: 41.77, low: 40.33, close: 41.3 },
  { day: "2026-02-18", open: 41.62, high: 41.9, low: 41.11, close: 41.62 },
  { day: "2026-02-19", open: 41.73, high: 42.37, low: 41.48, close: 41.83 },
  { day: "2026-02-20", open: 41.53, high: 41.71, low: 40.67, close: 40.76 },
  { day: "2026-02-23", open: 40.64, high: 41.17, low: 39.38, close: 39.81 },
  { day: "2026-02-24", open: 39.54, high: 39.75, low: 39.09, close: 39.67 },
  { day: "2026-02-25", open: 39.44, high: 40.24, low: 39.17, close: 39.91 },
  { day: "2026-02-26", open: 39.69, high: 40.13, low: 39.58, close: 39.76 },
  { day: "2026-02-27", open: 39.7, high: 39.86, low: 39.25, close: 39.43 },
  { day: "2026-03-02", open: 39.76, high: 40.58, low: 39.6, close: 40.09 },
  { day: "2026-03-03", open: 40.02, high: 40.5, low: 39.17, close: 39.54 },
  { day: "2026-03-04", open: 39.26, high: 40.08, low: 38.82, close: 39.9 },
  { day: "2026-03-05", open: 39.78, high: 40.07, low: 39.69, close: 39.87 },
  { day: "2026-03-06", open: 39.58, high: 39.93, low: 38.97, close: 39.21 },
  { day: "2026-03-09", open: 39.18, high: 39.71, low: 38.73, close: 39.02 },
  { day: "2026-03-10", open: 39.07, high: 39.64, low: 38.57, close: 39.51 },
  { day: "2026-03-11", open: 39.73, high: 39.9, low: 39.36, close: 39.5 },
  { day: "2026-03-12", open: 39.67, high: 40.78, low: 39.18, close: 40.25 },
  { day: "2026-03-13", open: 40.32, high: 40.58, low: 40.16, close: 40.26 },
];

export default function CandlestickChartLine() {
  return (
    <CandlestickChart
      data={prices}
      index="day"
      type="close-line"
      size="sm"
      label="Closing price of a tonne of oats"
      format={{ style: "currency", currency: "USD" }}
      locale="en-US"
      className="w-full max-w-sm"
    />
  );
}
