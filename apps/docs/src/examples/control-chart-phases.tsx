import { ControlChart } from "glowyx-ui";

const minutes = [
  34, 37, 33, 38, 35, 39, 36, 33, 37, 35, 38, 34, 36, 39, 26, 28, 25, 27, 29, 26, 24, 27, 25, 28,
  26, 27, 25, 28,
];
const batches = minutes.map((time, i) => ({ batch: `Batch ${i + 1}`, time }));

export default function ControlChartPhases() {
  return (
    <ControlChart
      data={batches}
      index="batch"
      valueKey="time"
      valueLabel="Baking time"
      phases={[
        { from: "Batch 1", label: "Old oven" },
        { from: "Batch 15", label: "After the repair" },
      ]}
      format={{ style: "unit", unit: "minute" }}
      label="Baking time before and after the repair"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
