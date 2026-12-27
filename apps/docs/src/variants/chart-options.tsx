import { ChartOptions } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartOptions from "../content/items/chart-options.ts";

const options = [
  {
    id: "by",
    label: "By",
    kind: "choice" as const,
    choices: [
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
    ],
  },
  { id: "compare", label: "Compare", kind: "toggle" as const },
];
const states = { normal: {}, changed: { by: "week", compare: true } };

export default function ChartOptionsVariant({ size, state }: CombinationOf<typeof chartOptions>) {
  return (
    <div className="w-72">
      <ChartOptions
        options={options}
        size={size}
        disabled={state === "disabled"}
        defaults={{}}
        defaultValue={state === "changed" ? states.changed : states.normal}
        label="Sales"
        locale="en-US"
      />
    </div>
  );
}
