import { FilterBar, type QueryCondition, type QueryField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type filterBar from "../content/items/filter-bar.ts";

const fields: QueryField[] = [
  {
    id: "status",
    label: "Status",
    kind: "choice",
    options: ["Open", "Waiting", "Paid", "Late"].map((label) => ({ value: label, label })),
  },
  { id: "total", label: "Total", kind: "number" },
  { id: "customer", label: "Customer", kind: "text" },
];

const status: QueryCondition = { id: "1", field: "status", operator: "is", value: ["Open"] };
const several: QueryCondition[] = [
  { ...status, value: ["Open", "Waiting", "Late"] },
  { id: "2", field: "total", operator: "between", value: [50, 2500] },
  { id: "3", field: "customer", operator: "not-empty" },
];
const conditions: Record<string, QueryCondition[]> = {
  "one filter": [status],
  empty: [],
  "pinned empty": [],
  "unknown field": [{ id: "2", field: "colour", operator: "is", value: "green" }, status],
};

export default function FilterBarVariant({ state, ...look }: CombinationOf<typeof filterBar>) {
  return (
    <div className="w-md max-w-full">
      <FilterBar
        {...look}
        aria-label={`Filters: ${state}`}
        locale="en-GB"
        fields={fields}
        defaultValue={conditions[state] ?? several}
        pinned={state === "pinned empty" ? ["status", "customer"] : undefined}
        disabled={state === "disabled"}
        readOnly={state === "read-only"}
      />
    </div>
  );
}
