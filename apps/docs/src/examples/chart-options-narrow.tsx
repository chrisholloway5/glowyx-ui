import { ChartOptions } from "glowyx-ui";

const options = [
  {
    id: "period",
    label: "Period",
    kind: "period" as const,
    priority: 3,
    choices: [
      { value: "day", label: "Today" },
      { value: "month", label: "This month" },
    ],
  },
  {
    id: "by",
    label: "By",
    kind: "choice" as const,
    priority: 2,
    choices: [
      { value: "hour", label: "Hour", disabled: "By hour only up to 7 days" },
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
    ],
  },
  { id: "compare", label: "Compare with last year", kind: "toggle" as const, priority: 1 },
];

export default function ChartOptionsNarrow() {
  return (
    <div className="w-full max-w-72">
      <ChartOptions
        options={options}
        defaults={{ period: "month", by: "day", compare: false }}
        defaultValue={{ period: "month", by: "week", compare: true }}
        label="Visitors"
      />
    </div>
  );
}
