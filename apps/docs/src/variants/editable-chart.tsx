import { EditableChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type editableChart from "../content/items/editable-chart.ts";

const months = [
  { month: "Jan", before: 38, plan: 40 },
  { month: "Feb", before: 44, plan: 52 },
  { month: "Mar", before: 50, plan: 47 },
  { month: "Apr", before: 49, plan: 64 },
];

export default function EditableChartVariant({
  variant,
  state,
  compare,
  size,
}: CombinationOf<typeof editableChart>) {
  return (
    <EditableChart
      data={months}
      index="month"
      valueKey="plan"
      valueLabel="Plan"
      variant={variant}
      size={size}
      max={80}
      compare={compare === "with" ? { key: "before", label: "Last year" } : undefined}
      locked={state === "locked" ? ["Feb"] : undefined}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
      label="Planned orders"
      locale="en-US"
      className="w-100 max-w-[80vw]"
    />
  );
}
