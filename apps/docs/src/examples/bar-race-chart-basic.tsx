"use client";

import { BarRaceChart } from "glowyx-ui";

/** Millions of people in 1920, how much a city grows by 2020, and the year in which it grows fastest. */
const cities = [
  ["Calder", 7.4, 2, 1935],
  ["Port Amsel", 5.6, 4.4, 1950],
  ["Verrane", 4.8, -0.9, 1960],
  ["Halden Bay", 3.9, 7.9, 1948],
  ["Ostervale", 3.1, 12.6, 1974],
  ["Tarn", 2.8, 1.7, 1940],
  ["Miravel", 2.2, 17.4, 1982],
  ["Kestrel Point", 1.9, 6.1, 1966],
  ["New Sorrel", 1.1, 14.9, 1992],
  ["Lindqvist", 1.6, 3.3, 1955],
  ["Anselm", 0.6, 20.8, 1999],
  ["Dunmore", 0.9, 9.7, 1985],
] as const;

const people = cities.flatMap(([city, start, growth, fastest]) =>
  Array.from({ length: 51 }, (_, i) => {
    const year = 1920 + i * 2;
    const grown = growth / (1 + Math.exp((fastest - year) / 9));
    return { city, year, people: Math.round((start + grown) * 10) / 10 };
  }),
);

export default function BarRaceChartBasic() {
  return (
    <BarRaceChart
      data={people}
      index="year"
      nameKey="city"
      valueKey="people"
      valueLabel="Millions of people"
      timeLabel="Year"
      speed={3}
      label="The ten largest cities, 1920 to 2020"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
