"use client";

import { LineChart, SeriesPicker, useSeriesColors } from "glowyx-ui";
import { useState } from "react";

const cities = [
  { id: "oslo", label: "Oslo", mean: 6 },
  { id: "rome", label: "Rome", mean: 16 },
  { id: "cairo", label: "Cairo", mean: 22 },
  { id: "lima", label: "Lima", mean: 19 },
  { id: "tokyo", label: "Tokyo", mean: 16 },
];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const rows: Record<string, string | number>[] = months.map((month, i) => ({
  month,
  ...Object.fromEntries(
    cities.map((city, n) => [city.id, city.mean + Math.round(7 * Math.sin((i - 3 - n / 3) / 1.9))]),
  ),
}));

export default function SeriesPickerBasic() {
  const [chosen, setChosen] = useState(["oslo", "rome"]);
  // The same colours as in the list of chosen ones.
  const colors = useSeriesColors(chosen);

  return (
    <div className="flex w-full flex-col items-start gap-3">
      <SeriesPicker series={cities} value={chosen} onValueChange={setChosen} />
      <LineChart
        className="w-full max-w-xl"
        data={rows}
        index="month"
        series={cities
          .filter((city) => chosen.includes(city.id))
          .map((city) => ({ key: city.id, label: city.label, color: colors[city.id] }))}
        label="Warmth by month, degrees"
      />
    </div>
  );
}
