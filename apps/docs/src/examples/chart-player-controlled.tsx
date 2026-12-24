"use client";

import {
  addressField,
  ChartPlayer,
  LollipopChart,
  useAddressState,
  useChartPlayer,
} from "glowyx-ui";

const years = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
const trips = [
  { line: "Old Town", each: [27, 14, 19, 25, 28, 30, 29] },
  { line: "Harbour", each: [41, 18, 26, 37, 43, 46, 52] },
  { line: "Airport", each: [58, 12, 20, 44, 55, 61, 63] },
  { line: "University", each: [33, 9, 15, 31, 34, 35, 38] },
];
const fields = { year: addressField.integer(2025, { min: 2019, max: 2025 }) };

export default function ChartPlayerControlled() {
  const [{ year }, setState] = useAddressState(fields, { prefix: "trips-" });
  const player = useChartPlayer({
    steps: years,
    step: years.indexOf(year),
    onStepChange: (step) => setState({ year: years[step] ?? 2025 }),
  });

  return (
    <div ref={player.ref} className="flex w-full max-w-xl flex-col gap-3">
      <ChartPlayer player={player} label="Year" placement="above" />
      <LollipopChart
        data={trips.map(({ line, each }) => ({ line, trips: each[player.step] ?? null }))}
        index="line"
        valueKey="trips"
        valueLabel="Trips"
        annotations={[{ type: "line", axis: "value", at: 70, label: "Goal" }]}
        label={`Thousands of trips a day in ${year}, by line`}
        locale="en-US"
      />
    </div>
  );
}
