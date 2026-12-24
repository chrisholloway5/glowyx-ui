import { HorizonChart } from "glowyx-ui";

const shops = ["Harbour", "Old Town", "Station", "University", "Riverside", "Airport"];

/** Made-up sales against the same day last week, as a share. The airport's shop was closed for two days. */
const days = Array.from({ length: 42 }, (_, day) => {
  const date = new Date(Date.UTC(2026, 1, 2 + day)).toISOString().slice(0, 10);
  const change = (shop: number) => {
    if (shop === 5 && (day === 20 || day === 21)) return null;
    const trend = 0.16 * Math.sin(day / 7 + shop * 1.9);
    return Number((trend + 0.09 * Math.sin(day * 1.3 + shop * 3)).toFixed(3));
  };
  return {
    date,
    ...Object.fromEntries(shops.map((name, shop) => [name, change(shop)])),
  } as { date: string } & Record<string, number | null>;
});

export default function HorizonChartChange() {
  return (
    <HorizonChart
      data={days}
      index="date"
      indexScale="time"
      series={shops.map((name) => ({ key: name, label: name }))}
      negative="offset"
      rowHeight="lg"
      label="Sales against the same day last week"
      format={{ style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 0 }}
      annotations={[{ type: "event", at: "2026-02-27", label: "New prices" }]}
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
