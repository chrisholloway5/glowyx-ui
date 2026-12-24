import { CheckboxTree } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type checkboxTree from "../content/items/checkbox-tree.ts";

const options = [
  {
    value: "money",
    label: "Money",
    children: [
      { value: "invoices", label: "Invoices" },
      { value: "payouts", label: "Payouts" },
    ],
  },
  { value: "members", label: "Members" },
];
const levels = [
  { value: "read", label: "Read" },
  { value: "write", label: "Write" },
];

export default function CheckboxTreeVariant({
  size,
  layout,
  counts,
  state,
}: CombinationOf<typeof checkboxTree>) {
  const ticked = state === "empty" ? [] : ["invoices", "members"];
  return (
    <CheckboxTree
      aria-label="Rights"
      options={options}
      size={size}
      levels={layout === "grid" ? levels : undefined}
      showCounts={counts === "counts"}
      defaultValue={layout === "grid" ? ticked.map((option) => `${option}:read`) : ticked}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
      aria-invalid={state === "invalid" || undefined}
      className="w-72 max-w-full"
    />
  );
}
