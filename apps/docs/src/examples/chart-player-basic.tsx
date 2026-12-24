"use client";

import {
  ChartFrame,
  ChartPlayer,
  ChartPlot,
  ChartPoints,
  useChartFrame,
  useChartPlayer,
} from "glowyx-ui";

const years = Array.from({ length: 61 }, (_, i) => 1960 + i);

/** An island's income in thousands, life expectancy and millions of people, in 1960 and in 2020. */
const islands = [
  { name: "Arran", income: [3, 34], life: [52, 74], people: [4, 7] },
  { name: "Belmar", income: [2, 12], life: [44, 70], people: [18, 52] },
  { name: "Corvo", income: [9, 47], life: [68, 83], people: [9, 10] },
  { name: "Dunmore", income: [1, 6], life: [38, 63], people: [6, 29] },
  { name: "Elba", income: [6, 27], life: [63, 77], people: [30, 41] },
] as const;

/** Rows without a dot hold the ends of the axis, so that it stays the same in every year. */
const ends = [0, 60].map((income) => ({ name: "", income, life: null }));

const between = ([from, to]: readonly [number, number], share: number) =>
  Math.round((from + (to - from) * share) * 10) / 10;

function Bubbles({ people }: { people: readonly number[] }) {
  const { marks } = useChartFrame();
  return (
    <ChartPoints
      fill="soft"
      points={(marks ?? []).map(({ id, row, x, y }) => ({
        id,
        x,
        y,
        size: 10 + 5 * Math.sqrt(people[row] ?? 0),
        series: 0,
        text: id,
      }))}
    />
  );
}

export default function ChartPlayerBasic() {
  const player = useChartPlayer({ steps: years, defaultSpeed: 6, glide: true });
  const share = player.position / (years.length - 1);
  const rows = islands.map(({ name, income, life }) => ({
    name,
    income: between(income, share),
    life: between(life, share),
  }));

  return (
    <div ref={player.ref} className="flex w-full max-w-xl flex-col gap-2">
      <ChartFrame
        data={[...rows, ...ends]}
        index="income"
        indexScale="number"
        rowText={(row) => rows[row]?.name ?? ""}
        series={[{ key: "life", label: "Life expectancy" }]}
        min={30}
        max={90}
        baseline="data"
        indexAxis={{ title: "Income in thousands" }}
        valueAxis={{ title: "Life expectancy" }}
        marks={({ point }) =>
          rows.map(({ name, life }, row) => ({ id: name, row, series: 0, ...point(row, life) }))
        }
        table={{
          head: ["Island", "Income in thousands", "Life expectancy"],
          rows: rows.map((row) => ({
            header: row.name,
            cells: [String(row.income), String(row.life)],
          })),
        }}
        animate="none"
        label="Income and life expectancy"
        description={`Five islands in ${years[player.step]}. Larger dots have more people.`}
        locale="en-US"
      >
        <ChartPlot>
          <Bubbles people={islands.map(({ people }) => between(people, share))} />
        </ChartPlot>
      </ChartFrame>
      <ChartPlayer player={player} label="Year" />
    </div>
  );
}
