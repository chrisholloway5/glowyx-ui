import { CandlestickChart } from "glowyx-ui";

const rates = [
  { at: "2026-03-10T09:00", open: 1.0842, high: 1.0851, low: 1.0839, close: 1.0848 },
  { at: "2026-03-10T10:00", open: 1.0848, high: 1.0856, low: 1.0845, close: 1.0846 },
  { at: "2026-03-10T11:00", open: 1.0846, high: 1.0849, low: 1.0831, close: 1.0834 },
  { at: "2026-03-10T12:00", open: 1.0834, high: 1.0838, low: 1.0822, close: 1.0826 },
  { at: "2026-03-10T13:00", open: 1.0826, high: 1.0841, low: 1.0824, close: 1.0839 },
  { at: "2026-03-10T14:00", open: 1.0839, high: 1.0862, low: 1.0837, close: 1.0859 },
  { at: "2026-03-10T15:00", open: 1.0859, high: 1.0874, low: 1.0855, close: 1.0871 },
  { at: "2026-03-10T16:00", open: 1.0871, high: 1.0873, low: 1.086, close: 1.0863 },
  { at: "2026-03-10T17:00", open: 1.0863, high: 1.0868, low: 1.0851, close: 1.0854 },
];

export default function CandlestickChartBars() {
  return (
    <CandlestickChart
      data={rates}
      index="at"
      type="bar"
      indexLabel="Hour"
      label="Euro in dollars, hour by hour"
      annotations={[
        { type: "event", at: "2026-03-10T14:00", label: "Rate decision", icon: "flag" },
      ]}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
