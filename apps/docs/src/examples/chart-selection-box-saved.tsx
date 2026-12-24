"use client";

import {
  type AddressField,
  AreaChart,
  ChartSelectionBox,
  type ChartSelectionBoxValue,
  useAddressState,
} from "glowyx-ui";

const months = [38, 41, 47, 52, 61, 74, 88, 91, 70, 55, 43, 40].map((nights, i) => ({
  month: new Date(Date.UTC(2026, i, 1)).toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  }),
  nights,
}));

/** The box as "5-8" in the address: the numbers of the first and the last row. */
const season: AddressField<ChartSelectionBoxValue | null> = {
  defaultValue: { from: 5, to: 8 },
  read: ([text = ""]) => {
    if (text === "") return null;
    const [from, to] = text.split("-").map(Number);
    return from !== undefined && to !== undefined && from <= to ? { from, to } : undefined;
  },
  write: (box) => [box ? `${box.from}-${box.to}` : ""],
};
const fields = { season };

export default function ChartSelectionBoxSaved() {
  const [{ season: boxed }, setState] = useAddressState(fields, { prefix: "nights-" });
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <AreaChart
        data={months}
        index="month"
        series={[{ key: "nights", label: "Nights" }]}
        label="Nights booked"
        locale="en-US"
      >
        <ChartSelectionBox
          axis="index"
          boxed={boxed}
          onBoxedChange={(next) => setState({ season: next })}
          selectLabel="Pick a season"
        />
      </AreaChart>
      <p className="text-muted-foreground text-sm">
        The season is in the address of this page: reload it, or send it to somebody.
      </p>
    </div>
  );
}
