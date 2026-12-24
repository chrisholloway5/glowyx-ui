import { RidgelineChart } from "glowyx-ui";

/** Invented readings: a hump each spring that comes a little earlier every year. */
const years = Array.from({ length: 20 }, (_, i) => String(2005 + i));
const weeks = Array.from({ length: 52 }, (_, week) => {
  const levels = years.map((year, i) => {
    const spring = Math.exp(-(((week - 22 + i * 0.4) / 5) ** 2));
    const autumn = Math.exp(-(((week - 40) / 4) ** 2)) * (0.3 + 0.2 * Math.sin(i));
    const small = 0.06 * Math.sin(week * 1.7 + i * 2.3) + 0.08;
    // The sensor was away for repair in the summer of 2014.
    const away = year === "2014" && week > 26 && week < 34;
    return [year, away ? null : Math.round((spring + autumn + small) * 100)] as const;
  });
  return { week: week + 1, ...Object.fromEntries(levels) } as Record<string, number | null>;
});

export default function RidgelineChartSeries() {
  return (
    <RidgelineChart
      data={weeks}
      index="week"
      indexScale="number"
      series={years.map((year) => ({ key: year, label: year }))}
      overlap={2.4}
      rowHeight="sm"
      valueLabel="Week of the year"
      label="Pollen in the air, year by year"
      indexLabel="Week"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
