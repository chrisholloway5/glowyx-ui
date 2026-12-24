import { LineChart } from "glowyx-ui";

const countries = Array.from({ length: 30 }, (_, i) => ({
  key: `c${i + 1}`,
  label: `Country ${i + 1}`,
}));

// A share for each country and year, in place of your own data.
const years = Array.from({ length: 13 }, (_, i) => {
  const row: Record<string, number | string> = { year: String(2013 + i) };
  countries.forEach(({ key }, c) => {
    row[key] = (12 + ((c * 17) % 38) + i * (((c * 7) % 11) / 8 - 0.2) + Math.sin(i + c * 2)) / 100;
  });
  row.portugal = (24 + i * 3.4 + Math.sin(i) * 2) / 100;
  return row;
});

export default function LineChartMany() {
  return (
    <LineChart
      data={years}
      index="year"
      series={[
        { key: "portugal", label: "Portugal" },
        ...countries.map((country) => ({ ...country, muted: true })),
      ]}
      label="Renewable energy in Portugal and 30 other countries"
      labels="ends"
      format={{ style: "percent" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
